import * as THREE from "three";
import { sides as fewer } from "./clay";

/** Patterns the `woven` material draws, by number. */
export const WEAVES = ["none", "stripes", "bars", "plaid", "dots", "diamond", "chevron", "meander", "step", "cross-stitch", "strip", "cloud", "floral", "roundel", "rib", "mail", "scale", "swirl", "saddle", "seam"] as const;
/** `u` repeats round and `v` along. */
export type Weave = { kind: (typeof WEAVES)[number]; u: number; v: number; ink: THREE.Color };
type Paint = THREE.Color | ((u: number, v: number) => THREE.Color);
export type Look = { gloss?: number; weave?: Weave; /** Joined edge to edge, so the seam is smoothed away. */ closed?: boolean };

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _t = new THREE.Vector3();
/** A surface over a grid: `u` runs round from the front toward the figure's left, `v` from the top down. */
export const sheet = (cols: number, rows: number, at: (u: number, v: number, out: THREE.Vector3) => void, paint: Paint, o: Look = {}) => mesh(fewer(cols, 10), fewer(rows, 4), at, paint, o);
function mesh(cols: number, rows: number, at: (u: number, v: number, out: THREE.Vector3) => void, paint: Paint, o: Look) {
  const n = (cols + 1) * (rows + 1), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), weave = new Float32Array(n * 3), ink = new Float32Array(n * 3), index: number[] = [], w = o.weave, kind = w ? WEAVES.indexOf(w.kind) : 0;
  for (let j = 0, k = 0; j <= rows; j++) for (let i = 0; i <= cols; i++, k++) {
    const u = i / cols, v = j / rows;
    at(u, v, _a); _a.toArray(pos, k * 3);
    (paint instanceof THREE.Color ? paint : paint(u, v)).toArray(col, k * 3);
    if (w) { weave[k * 3] = kind; weave[k * 3 + 1] = u * w.u; weave[k * 3 + 2] = v * w.v; w.ink.toArray(ink, k * 3); }
    if (i < cols && j < rows) index.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  if (o.closed) { const q = g.attributes.normal; for (let j = 0; j <= rows; j++) { const a = j * (cols + 1), b = a + cols; _a.fromBufferAttribute(q, a).add(_b.fromBufferAttribute(q, b)).normalize(); q.setXYZ(a, _a.x, _a.y, _a.z); q.setXYZ(b, _a.x, _a.y, _a.z); } }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("gloss", new THREE.BufferAttribute(new Float32Array(n).fill(o.gloss ?? 0.16), 1));
  g.setAttribute("weave", new THREE.BufferAttribute(weave, 3));
  g.setAttribute("ink", new THREE.BufferAttribute(ink, 3));
  return g;
}
/** Where a strand is, which way is up from whatever it lies on, and how wide and thick it is there. */
export type Lie = { p: THREE.Vector3; o: THREE.Vector3; w: number; h: number };
/** A strap, sash or lock of hair. `lie` fills in the place for 0 to 1. A `half` strand has no underside. */
export function strand(stops: number, round: number, lie: (t: number, out: Lie) => void, paint: THREE.Color | ((t: number, top: number) => THREE.Color), o: Look & { half?: boolean } = {}) {
  const steps = fewer(stops, 5), sides = fewer(round, 4);
  const at: Lie[] = Array.from({ length: steps + 1 }, (_, j) => { const l = { p: new THREE.Vector3(), o: new THREE.Vector3(0, 0, 1), w: 0.02, h: 0.01 }; lie(j / steps, l); return l; });
  const across = at.map((l, j) => new THREE.Vector3().crossVectors(_t.copy(at[Math.min(steps, j + 1)].p).sub(at[Math.max(0, j - 1)].p), l.o).normalize());
  const up = at.map((_l, j) => new THREE.Vector3().crossVectors(across[j], _t.copy(at[Math.min(steps, j + 1)].p).sub(at[Math.max(0, j - 1)].p)).normalize());
  const arc = o.half ? Math.PI : Math.PI * 2, from = o.half ? -Math.PI / 2 : -Math.PI;
  return mesh(sides, steps, (u, v, out) => { const j = Math.round(v * steps), l = at[j], a = from + u * arc; out.copy(l.p).addScaledVector(across[j], -Math.sin(a) * l.w).addScaledVector(up[j], Math.cos(a) * l.h); }, paint instanceof THREE.Color ? paint : (u, v) => paint(v, Math.cos(from + u * arc)), { ...o, closed: !o.half });
}
/** Points on a smooth line through a few. */
export function along(points: THREE.Vector3[], closed = false) { const c = new THREE.CatmullRomCurve3(points, closed, "centripetal"); return (t: number, out: THREE.Vector3) => c.getPoint(Math.min(1, Math.max(0, t)), out); }
/** Heights and radii joined by a smooth line. The heights must run one way. */
export function outline(points: [y: number, r: number][]) {
  const p = [...points].sort((a, b) => a[0] - b[0]);
  return (y: number) => { let i = 0; while (i < p.length - 2 && y > p[i + 1][0]) i++; const q = Math.min(1, Math.max(0, (y - p[i][0]) / (p[i + 1][0] - p[i][0]))), a = p[Math.max(0, i - 1)][1], b = p[i][1], c = p[i + 1][1], d = p[Math.min(p.length - 1, i + 2)][1]; return 0.5 * (2 * b + (c - a) * q + (2 * a - 5 * b + 4 * c - d) * q * q + (3 * b - a - 3 * c + d) * q * q * q); };
}

/** Cloth as dyed: the wardrobe's own hex, lifted a little out of the dark so its folds show. */
export function dyed(hex: string | undefined, or = "#e8c068") {
  const c = new THREE.Color(hex ?? or), q = { h: 0, s: 0, l: 0 };
  c.getHSL(q, THREE.SRGBColorSpace);
  return c.setHSL(q.h, Math.min(1, q.s * 1.13), 0.075 + q.l * 0.86, THREE.SRGBColorSpace);
}
/** What a surface is made of, for the `woven` material: nothing that frays, a plain weave, wool, silk, hide. */
export const STUFFS = { bare: 0, plain: 1, wool: 2, silk: 3, hide: 4 } as const;
/** Relative ease of folding, shared by the cut of the hem and its response to motion. */
export const drapeOf = (material?: string) => [1, 1, 0.77, 1.18, 0.54][stuffOf(material)];
export const stuffOf = (material = "") => /silk|satin|brocade|velvet/.test(material) ? STUFFS.silk : /wool|felt|fur|camelid/.test(material) ? STUFFS.wool : /hide|leather/.test(material) ? STUFFS.hide : STUFFS.plain;
export const lit = (c: THREE.Color, k: number) => c.clone().multiplyScalar(k);
export const blend = (a: THREE.Color, b: THREE.Color | string, k: number) => a.clone().lerp(b instanceof THREE.Color ? b : _k.set(b), k);
const _k = new THREE.Color();
/** How well a colour shows on another: a pale ink for dark cloth and a dark one for pale. */
export function against(ground: THREE.Color, wish: THREE.Color) {
  const l = (c: THREE.Color) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  if (Math.abs(Math.sqrt(l(ground)) - Math.sqrt(l(wish))) > 0.16) return wish.clone();
  return l(ground) > 0.3 ? blend(wish, "#3a2030", 0.55) : blend(wish, "#ffe9b8", 0.62);
}

/** Paints shade into every part: undersides turn warm and dark, never grey. */
export function warmed(parts: THREE.BufferGeometry[], low: number, high: number) {
  for (const g of parts) {
    const n = g.attributes.position.count, p = g.attributes.position, q = g.attributes.normal, c = g.attributes.color;
    for (let i = 0; i < n; i++) { const v = (0.87 + 0.13 * q.getY(i)) * (0.9 + 0.1 * Math.min(1, Math.max(0, (p.getY(i) - low) / (high - low)))); c.setXYZ(i, c.getX(i) * v, c.getY(i) * v * v, c.getZ(i) * v * (0.5 + v * 0.5)); }
  }
}
/** Gives plain parts the empty weave the material expects, and each its stuff: by how it shines, cloth being the dullest. `soil` is 0 to 1. */
export function plain(parts: THREE.BufferGeometry[], cloth?: number, soil = 0) {
  for (const g of parts) {
    const n = g.attributes.position.count, shine = g.attributes.gloss?.getX(0) ?? 0;
    const like = (k: number) => Math.abs(shine - k) < 0.004;
    const own = cloth === undefined ? (g.attributes.weave ? STUFFS.plain : STUFFS.bare)
      : shine <= 0.255 ? cloth : like(FRAYLESS.hide) ? STUFFS.hide : like(FRAYLESS.silk) ? STUFFS.silk
      : like(FRAYLESS.skin) ? -1 : like(FRAYLESS.hair) ? -2 : like(FRAYLESS.glint) ? -3 : like(FRAYLESS.metal) ? -4 : like(FRAYLESS.gem) ? -5 : STUFFS.bare;
    for (const k of ["weave", "ink"]) if (!g.attributes[k]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    if (!g.attributes.fab) g.setAttribute("fab", new THREE.BufferAttribute(new Float32Array(n).fill(own + (own > 0 ? soil * 0.9 : 0)), 1));
  }
}
/** Finishes carried through the single skinned draw. Negative fabric codes skip the yarn and soil. */
export const FRAYLESS = { hide: 0.5, silk: 0.4, skin: 0.365, hair: 0.425, glint: 0.995, metal: 0.95, gem: 0.855 };

/**
 * How cloth gathered to `n` folds stands round a waist or a neck: 1 on a ridge, -1 at the bottom of a fold. Some
 * are deep and some shallow, none quite evenly spaced, and the valleys are sharper than the ridges.
 */
export function pleats(n: number, seed: number) {
  const p = (k: number) => ((seed * (k * 37 + 11)) % 628) / 100;
  const [a, b, c, d] = [p(1), p(2), p(3), p(4)];
  return (az: number) => { const q = az * n + a + 0.6 * Math.sin(az * 2 + b) + 0.35 * Math.sin(az * 3 + c); return (2 * Math.abs(Math.cos(q / 2)) ** 0.8 - 1) * (0.74 + 0.26 * Math.sin(az * 2 + d)); };
}
/** Shade in a fold, `deep` how much there is of it. */
export const folded = (c: THREE.Color, h: number, deep: number) => { const k = Math.min(1, Math.max(0, 0.5 - 0.5 * h)) ** 1.5 * deep; return new THREE.Color(c.r * (1.05 - k * 0.62), c.g * (1.05 - k * 0.7), c.b * (1.05 - k * 0.7)); };
