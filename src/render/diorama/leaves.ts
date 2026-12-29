import * as THREE from "three";
import { ball, part, tube } from "./clay";
import { bodyColour, bounds, hash, lum, palette, toy, type Pixels } from "./pixels";

/** One palm leaf: a rib that arches over, hung with a comb of narrow leaflets down each side. */
export function frond(turn: number, rise: number, long: number, dark: THREE.Color, light: THREE.Color) {
  const out: THREE.BufferGeometry[] = [], n = 12, at = v3(0, 0, 0), up = v3(0, 1, 0), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1), angle = rise - s * s * 1.75 - s * 0.35, along = v3(Math.cos(angle), Math.sin(angle), 0), size = 0.2 + 0.52 * Math.sin(Math.PI * Math.min(1, 0.16 + s * 0.8));
    at.addScaledVector(along, long / n);
    for (const side of i === n - 1 ? [0] : [-1, 1]) {
      const dir = along.clone().multiplyScalar(side ? 0.62 : 1).add(v3(0, side ? -0.34 - s * 0.3 : -0.2, side)).normalize(), face = up.clone().addScaledVector(dir, -dir.y).normalize();
      out.push(blade(0, 0, size, 0.105, 0.14, 0, dark.clone().lerp(light, 0.1 + s * 0.2), dark.clone().lerp(light, 0.55 + s * 0.4), 0.5, 3).applyMatrix4(m.makeBasis(dir.clone().cross(face), dir, face).setPosition(at)));
    }
  }
  const rib = part(tube(0.35, 1, 6), light.clone().lerp(new THREE.Color("#c9b35a"), 0.4), [0, 0.32, 0], [0, 0, 0], [0.035, 0.64, 0.035], 0.4).rotateZ(rise - Math.PI / 2);
  return [...out, rib].map((g) => g.rotateY(turn));
}
/** Points spread evenly over a ball. */
export function spread(n: number, i: number) {
  const y = 1 - ((i + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), a = i * 2.3999632;
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
}
/** Pointed leaves laid over a ball like shingles, deep blue-green beneath and sunlit on top. The first part is the heart, which casts the shadow. */
export function foliage(centre: THREE.Vector3, r: [number, number, number], leaf: number, dark: THREE.Color, light: THREE.Color, seed: number, count = 0, droop = 0.25) {
  // Few big plates, each catching the light its own way, read as leaves from here; many small ones read as fur.
  if (!count) leaf *= 1.26;
  const n = count || Math.min(520, Math.round(((r[0] * r[1] + r[0] * r[2] + r[1] * r[2]) * 9.2) / (leaf * leaf)));
  const pos: number[] = [], nor: number[] = [], colour: number[] = [], gloss: number[] = [], index: number[] = [], c = new THREE.Color(), size = v3(...r);
  const deep = dark.clone().multiplyScalar(0.55).lerp(new THREE.Color("#06303a"), 0.3), glow = light.clone().lerp(new THREE.Color("#eaff8a"), 0.07);
  for (let i = 0; i < n; i++) {
    const d = spread(n, i);
    if (d.y < -0.8) continue;
    const j = hash(i, seed, 1), q = hash(i, seed, 2), lift = 0.96 + hash(i, seed, 3) * 0.1, at = d.clone().multiply(size).multiplyScalar(lift).add(centre), down = v3(0, -1, 0).addScaledVector(d, d.y);
    // At the crown there is no downhill, so leaves there fan out as a rosette.
    if (down.length() < 0.28) down.set(Math.cos(i * 2.4), 0, Math.sin(i * 2.4)).addScaledVector(d, -d.dot(down));
    down.normalize().applyAxisAngle(d, (j - 0.5) * 1.3);
    const side = v3(0, 0, 0).crossVectors(d, down).normalize(), len = leaf * (0.95 + j * 0.45), wide = len * (0.35 + q * 0.08), tint = (hash(i, seed, 4) - 0.5) * 0.26, turn = (hash(i, seed, 5) - 0.5) * 0.5, base = pos.length / 3, sky = d.y * 0.5 + 0.5, hue = (q - 0.5) * 0.3;
    const put = (along: number, across: number, up: number, t: number) => {
      const p = at.clone().addScaledVector(down, along * len).addScaledVector(side, across * wide).addScaledVector(d, up * len);
      pos.push(p.x, p.y, p.z);
      const m = d.clone().addScaledVector(side, across * 0.62 + turn).addScaledVector(down, (along - 0.35) * 0.7 + turn * 0.6).normalize();
      nor.push(m.x, m.y, m.z);
      const k = Math.min(1, Math.max(0, sky * 0.94 + t * 0.34 - 0.26 + hue * 0.6 + tint));
      c.copy(deep).lerp(dark, Math.min(1, k * 2)).lerp(k > 0.5 ? glow : dark, Math.max(0, k * 2 - 1));
      colour.push(c.r, c.g, c.b);
      gloss.push(0.24 + t * 0.26);
    };
    const tip = 0.3 - droop * 0.5;
    put(-0.12, 0, 0.02, 0); put(0.2, -0.86, 0.1, 0.35); put(0.2, 0, 0.17, 0.3); put(0.2, 0.86, 0.1, 0.35); put(0.55, -0.8, 0.08 + tip * 0.4, 0.7); put(0.55, 0, 0.16 + tip * 0.4, 0.62); put(0.55, 0.8, 0.08 + tip * 0.4, 0.7); put(1, 0, tip, 1);
    index.push(...[0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 4, 7, 5, 5, 7, 6].map((k) => base + k));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3));
  g.setAttribute("gloss", new THREE.Float32BufferAttribute(gloss, 1));
  g.setIndex(index);
  const heart = part(ball(14, 10), deep, centre.toArray(), [0, 0, 0], [r[0] * 0.95, r[1] * 0.93, r[2] * 0.95], 0, dark.clone().multiplyScalar(0.8));
  heart.userData.heart = true;
  return [heart, g];
}
/** A curved tapering blade from the ground. */
export function blade(x: number, z: number, h: number, w: number, lean: number, turn: number, low: THREE.Color, high: THREE.Color, gloss = 0.45, steps = 3, power = 0.8) {
  const pos: number[] = [], nor: number[] = [], colour: number[] = [], g: number[] = [], index: number[] = [], c = new THREE.Color(), cs = Math.cos(turn), sn = Math.sin(turn);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, out = lean * t * t, y = h * (t - 0.18 * lean * t * t), half = (w / 2) * (1 - t ** 1.8) + 0.004;
    for (const s of i === steps ? [0] : [-1, 0, 1]) {
      const px = s * half, pz = out + (s ? 0 : half * 0.45);
      pos.push(x + px * cs + pz * sn, y, z - px * sn + pz * cs);
      const nx = s * 0.55, nz = 0.75, ny = 0.75 + t * 0.4, l = Math.hypot(nx, ny, nz);
      nor.push((nx * cs + nz * sn) / l, ny / l, (-nx * sn + nz * cs) / l);
      c.copy(low).lerp(high, t ** power);
      colour.push(c.r, c.g, c.b);
      g.push(gloss * (0.3 + t * 0.7));
    }
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 3, b = a + 3;
    if (i === steps - 1) index.push(a, a + 1, b, a + 1, a + 2, b);
    else index.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3));
  geo.setAttribute("gloss", new THREE.Float32BufferAttribute(g, 1));
  geo.setIndex(index);
  return geo;
}
export function clump(n: number, h: number, w: number, spreadBy: number, lean: number, low: THREE.Color, high: THREE.Color, seed: number, gloss = 0.45, steps = 3) {
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2.3999632, r = Math.sqrt((i + 0.4) / n) * spreadBy, j = hash(i, seed, 7);
    return blade(Math.cos(a) * r, Math.sin(a) * r, h * (0.72 + j * 0.4) * (1 - (r / spreadBy) * 0.18), w * (0.85 + j * 0.3), lean * (0.4 + (r / spreadBy) * 0.8), Math.PI / 2 - a + (j - 0.5) * 0.9, low, high, gloss, steps);
  });
}
export function trunk(h: number, r: number, bark: THREE.Color, lean = 0) {
  const g = new THREE.CylinderGeometry(r * 0.62, r, h, 9, 5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + h / 2, t = y / h, a = Math.atan2(p.getZ(i), p.getX(i)), flare = 1 + Math.max(0, 0.24 - t) ** 2 * 13 * (1 + 0.6 * Math.cos(a * 5));
    p.setXYZ(i, p.getX(i) * flare + Math.sin(t * 2.2) * lean, y, p.getZ(i) * flare);
  }
  g.computeVertexNormals();
  return part(g, bark.clone().multiplyScalar(0.72), [0, 0, 0], [0, 0, 0], 1, 0.15, bark.clone().multiplyScalar(1.12));
}
export const greens = (p: Pixels | undefined, dark: string, light: string): [THREE.Color, THREE.Color] => {
  if (!p) return [new THREE.Color(dark), new THREE.Color(light)];
  const b = bounds(p), leafy = palette(p, { l: b.l, r: b.r, t: b.t, b: b.t + Math.ceil((b.b - b.t) * 0.6) }, 26).filter((o) => o.n > 5 && Math.max(...o.c) - Math.min(...o.c) > 34 && !(o.c[0] > o.c[1] * 1.12 && o.c[0] < 150)).sort((x, y) => lum(x.c) - lum(y.c));
  // Bark and blossom share the upper sprite with the leaves; where green is a fair part of it, green is the leaf.
  const green = leafy.filter((o) => o.c[1] > o.c[0] * 0.92 && o.c[1] > o.c[2]), sum = (l: typeof leafy) => l.reduce((n, o) => n + o.n, 0);
  if (green.length > 1 && sum(green) > sum(leafy) * 0.35) leafy.splice(0, leafy.length, ...green);
  if (leafy.length < 2) return [new THREE.Color(dark), new THREE.Color(light)];
  const lo = leafy[Math.floor(leafy.length * 0.2)].c, hi = leafy[Math.floor(leafy.length * 0.8)].c;
  return [toy(lo, 1.25, 0.82), toy(hi, 1.22, 1.02)];
};
export const barkOf = (p?: Pixels) => {
  if (!p) return new THREE.Color("#7a5334");
  const b = bounds(p), m = (b.l + b.r) >> 1;
  return toy(bodyColour(p, { l: m - 8, r: m + 8, t: b.b - Math.ceil((b.b - b.t) * 0.22), b: b.b }), 1.15, 1);
};
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function rock(seed: number, colour: THREE.Color, flat = 0.72) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, d = v3(0, 0, 0);
  const planes = Array.from({ length: 9 }, (_, i) => ({ n: v3(hash(i, seed, 1) - 0.5, hash(i, seed, 2) - 0.35, hash(i, seed, 3) - 0.5).normalize(), k: 0.68 + hash(i, seed, 4) * 0.22 }));
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    let r = 1;
    for (const { n, k } of planes) { const c = d.dot(n); if (c > 0) r = Math.min(r, k / c); }
    p.setXYZ(i, d.x * r, d.y * r * flat, d.z * r);
  }
  g.computeVertexNormals();
  return part(g, colour.clone().multiplyScalar(0.72), [0, 0, 0], [0, 0, 0], 1, 0.2, colour.clone().multiplyScalar(1.15));
}
/** One broad leaf with a pale rib and faint veins, widest `peak` of the way along and arching over by `bend`. */
export function paddle(long: number, wide: number, bend: number, low: THREE.Color, high: THREE.Color, peak = 0.42, gloss = 0.5) {
  const rows = 9, pos: number[] = [], colour: number[] = [], shine: number[] = [], index: number[] = [], c = new THREE.Color(), rib = high.clone().lerp(new THREE.Color("#f4ffc0"), 0.4);
  for (let j = 0; j <= rows; j++) for (let i = -2; i <= 2; i++) {
    const t = j / rows, k = t < peak ? t / peak : (1 - t) / (1 - peak), half = (wide / 2) * Math.sin(Math.min(1, k) * 1.5708) ** 0.62 + 0.006, across = i / 2;
    pos.push(across * half, long * (t - 0.3 * bend * t * t * t), long * bend * t * t * 0.9 - Math.abs(across) * half * 0.34);
    c.copy(low).lerp(high, 0.18 + 0.62 * t + 0.16 * (1 - Math.abs(across))).multiplyScalar(1 + 0.08 * Math.sin(t * 34 - Math.abs(across) * 5));
    if (!i) c.lerp(rib, 0.62);
    colour.push(c.r, c.g, c.b); shine.push(gloss);
    if (j < rows && i < 2) { const a = j * 5 + i + 2; index.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3)); g.setAttribute("gloss", new THREE.Float32BufferAttribute(shine, 1));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}
