import * as THREE from "three";
import type { Place } from "../../core/types";
import { buildingModel } from "../../content/graphics/models";
import { ball, block, clay, join, part, ring, tube } from "./clay";
import { alphaAt, bleed, bounds, hash, lum, noise, painted, paintTexture, palette, reliefTexture, seedOf, span, toy, unline, type Pixels, type RGB } from "./pixels";
import { straw } from "./swatch";
import { Mesher, plump, revolve } from "./solids";

const PX = 1 / 16;
/** Walls stand a little shorter than drawn, so a street stays readable from above. */
const TALL = 0.84 / 16;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

let trimMat: THREE.Material | undefined, thatchMat: THREE.Material | undefined;
const thatchSkin = () => { if (!thatchMat) { const s = straw(); thatchMat = clay({ vertex: true, map: s.map, normal: s.relief, normalScale: 1.3, rough: 0.92, veil: true, double: true }); } return thatchMat; };
const trim = () => (trimMat ??= clay({ vertex: true, gloss: true, veil: true, double: true }));

type Band = { eave: number; base: number; top: number };
type Read = { wall: { l: number; r: number }; bands: Band[]; roof: "side" | "hip" | "front" | "flat" | "none"; ridge: number; over: number; spikes: { l: number; r: number; t: number; b: number }[]; peak: number };

/** Finds the walls and roofs in a square-on drawing. */
function read(p: Pixels, base: number, windowTop: number, flat: number): Read {
  const box = bounds(p), wide = new Array<number>(p.h).fill(0), spans: ([number, number] | undefined)[] = [];
  for (let y = 0; y < p.h; y++) { const s = span(p, y); spans[y] = s; wide[y] = s ? s[1] - s[0] : 0; }
  const max = Math.max(...wide);
  let top = box.t, peaked = false;
  for (let y = box.t; y < box.b; y++) if (wide[y] >= max * 0.35) {
    const before = wide[Math.max(box.t, y - 2)];
    if (y > box.t + 1 && wide[y] - before > max * 0.16) top = y;
    else if (y > box.t + 2) { peaked = true; top = box.t; while (top < y && wide[top] < 5) top++; }
    break;
  }
  const spikes: Read["spikes"] = [];
  if (top > box.t + 2 && !peaked) {
    // Chimneys, bell-cotes and spires: whatever stands clear of the roof line.
    let run = -1;
    for (let x = box.l; x <= box.r; x++) {
      let tall = 0;
      for (let y = top - 1; y >= box.t; y--) { if (alphaAt(p, x, y) > 100) tall = top - y; else if (y < top - 3) break; }
      if (tall > 2 && run < 0) run = x;
      if (tall <= 2 && run >= 0) { let t = top; for (let y = box.t; y < top; y++) { let any = false; for (let q = run; q < x; q++) any ||= alphaAt(p, q, y) > 100; if (any) { t = y; break; } } if (x - run > 2) spikes.push({ l: run, r: x, t, b: top }); run = -1; }
    }
  }
  // The roof ends where the outline steps in to the walls.
  let eave = -1;
  // A few lit frames carry stray lines across the roof, so an opening up there is no guide.
  const floor = Math.min(base - 14, windowTop > top + 20 ? windowTop : base - 14);
  for (let y = top + 8; y <= floor + 4 && y < base - 8; y++) if (wide[y] > max * 0.5 && wide[y] - wide[y + 3] >= (flat > 1 ? 5 : 3) && y - top >= 14) { eave = y + 2; flat = 0; break; }
  if (eave < 0) {
    let best = 0;
    for (let y = top + Math.max(5, (base - top) * 0.12); y < floor; y++) {
      const a = spans[Math.floor(y)], b = spans[Math.floor(y) + 1];
      if (!a || !b) continue;
      let hit = 0, n = 0;
      for (let x = Math.max(a[0], b[0]); x < Math.min(a[1], b[1]); x++) { const i = (Math.floor(y) * p.w + x) * 4, j = i + p.w * 4; n++; if (Math.abs(p.data[i] - p.data[j]) + Math.abs(p.data[i + 1] - p.data[j + 1]) + Math.abs(p.data[i + 2] - p.data[j + 2]) > 52) hit++; }
      const score = (hit / Math.max(1, n)) * (0.7 + (0.5 * (y - top)) / (base - top));
      if (score > best && hit / n > 0.55) { best = score; eave = Math.floor(y) + 1; }
    }
    if (!flat) {
      // Walls as wide as their roof: the eave is where roof colour gives way to wall colour.
      const mean = (y: number) => { const s = spans[y], m = [0, 0, 0]; if (!s) return m; for (let x = s[0] + 3; x < s[1] - 3; x++) for (let k = 0; k < 3; k++) m[k] += p.data[(y * p.w + x) * 4 + k] / Math.max(1, s[1] - s[0] - 6); return m; };
      const rows = Array.from({ length: p.h }, (_, y) => mean(y)), band = (y: number, n: number) => [0, 1, 2].map((k) => { let v = 0; for (let j = 0; j < 7; j++) v += rows[Math.min(p.h - 1, Math.max(0, y + n * (j + 1)))][k] / 7; return v; });
      let change = 24;
      for (let y = top + 14; y < Math.max(top + 15, floor); y++) { const u = band(y, -1), d = band(y, 1), g = Math.hypot(u[0] - d[0], u[1] - d[1], u[2] - d[2]); if (g > change) { change = g; eave = y; } }
    }
    if (eave < 0) eave = flat ? Math.round(top + (base - top) * 0.24) : top + 3;
  }
  const drawn = spans[Math.min(p.h - 1, Math.floor((eave + base) / 2))] ?? [box.l, box.r], mid: [number, number] = [drawn[0] + 1, drawn[1] - 1], over = Math.max(0, (Math.max(...wide.slice(top, eave)) - (mid[1] - mid[0])) / 2);
  const at = (y: number) => wide[Math.min(p.h - 1, Math.round(y))], ridge = at(top + 2) / Math.max(1, Math.max(...wide.slice(top, eave)));
  let peak = 0;
  if (peaked) { let y = top; while (y < eave && wide[y] < max * 0.93) y++; peak = y - top; }
  const roof: Read["roof"] = peaked && peak > 8 && ridge < 0.3 ? "front" : flat ? "flat" : eave - top < 6 ? "none" : ridge > 0.87 ? "side" : "hip";
  const bands: Band[] = [{ eave, base, top }];
  if (roof === "side" || roof === "hip") {
    // A compound is drawn as one hall behind another: roof, wall, court, roof, wall.
    const tones = palette(p, { l: mid[0], r: mid[1], t: top + 3, b: Math.min(eave, top + 40) }).slice(0, 3).map((o) => o.c), like: boolean[] = [];
    const l = Math.round(mid[0] + (mid[1] - mid[0]) * 0.3), r = Math.round(mid[0] + (mid[1] - mid[0]) * 0.7);
    for (let y = 0; y < p.h; y++) { let n = 0; for (let x = l; x < r; x++) { const i = (y * p.w + x) * 4; for (const t of tones) if (Math.hypot(t[0] - p.data[i], t[1] - p.data[i + 1], t[2] - p.data[i + 2]) < 38) { n++; break; } } like[y] = n / (r - l) > 0.66; }
    const runs: [number, number][] = [];
    for (let y = top, from = -1; y <= base; y++) { if (like[y] || like[y + 1] || like[y + 2]) { if (from < 0) from = y; } else if (from >= 0) { if (y - from > 22) runs.push([from, y]); from = -1; } }
    if (runs.length > 1 && base - top > 190) {
      bands.length = 0;
      runs.forEach(([a, b], i) => bands.push({ top: i ? a : top, eave: b + 3, base: i === runs.length - 1 ? base : Math.min(runs[i + 1][0], b + 66) }));
    }
  }
  return { wall: { l: mid[0], r: mid[1] }, bands, roof, ridge, over: over * PX, spikes, peak };
}

type Style = "rib" | "shingle" | "thatch" | "sheet";
const styleOf = (m: string): Style => (/thatch|reed|bark|hide|palm|grass|ichu/.test(m) ? "thatch" : /pantile|kawara|giwa|terracotta|tile/.test(m) ? "rib" : /slate|shingle|wood|stone/.test(m) ? "shingle" : "sheet");
type Slope = { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; d: THREE.Vector3; sag: number; flick: number };
/** A point on a roof face: u along the eave, w up to the ridge. Eastern roofs dip, and lift at the corners. */
function on(s: Slope, u: number, w: number, out = v(0, 0, 0)) {
  const e = s.a.clone().lerp(s.b, u), r = s.d.clone().lerp(s.c, u);
  out.copy(e).lerp(r, w);
  out.y += -s.sag * Math.sin(Math.PI * Math.min(1, w * 1.05)) + s.flick * Math.pow(Math.abs(u * 2 - 1), 4) * (1 - w) ** 2;
  return out;
}
function cover(m: Mesher, s: Slope, style: Style, tones: THREE.Color[], seed: number) {
  const wide = s.a.distanceTo(s.b), up = Math.max(0.3, s.a.clone().lerp(s.b, 0.5).distanceTo(s.d.clone().lerp(s.c, 0.5))), out = s.b.clone().sub(s.a).cross(s.d.clone().sub(s.a)).normalize();
  if (out.y < 0) out.negate();
  const lift = (u: number, w: number, h: number) => on(s, u, w).addScaledVector(out, h), tone = (i: number, j: number) => { const t = tones[Math.floor(hash(i, j, seed) * tones.length)].clone(); return t.multiplyScalar(0.92 + hash(i, j, seed + 1) * 0.18); };
  // The boards beneath, and a thick edge at the eave.
  const dark = tones[0].clone().multiplyScalar(0.5), N = s.sag || s.flick ? 10 : 1, board = s.sag ? -0.07 : 0.02;
  for (let i = 0; i < N; i++) for (let j = 0; j < (s.sag ? 5 : 1); j++) {
    const k = s.sag ? 5 : 1, u0 = i / N, u1 = (i + 1) / N;
    m.tint(lift(u0, j / k, board), lift(u1, j / k, board), lift(u1, (j + 1) / k, board), lift(u0, (j + 1) / k, board), dark, 0.2);
    if (!j) { m.tint(lift(u0, 0, -0.13), lift(u1, 0, -0.13), lift(u1, 0, 0.03), lift(u0, 0, 0.03), dark, 0.2); }
    m.tint(lift(u1, j / k, -0.13), lift(u0, j / k, -0.13), lift(u0, (j + 1) / k, -0.13), lift(u1, (j + 1) / k, -0.13), dark, 0);
  }
  if (style === "rib") {
    const n = Math.max(3, Math.round(wide / 0.3)), rows = Math.max(3, Math.round(up / 0.42)), r = (wide / n) * 0.34;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, du = r / wide;
      for (let j = 0; j < rows; j++) {
        const w0 = j / rows, w1 = (j + 1.04) / rows, c = tone(i, j), low = c.clone().multiplyScalar(0.8), tip = 1.12;
        const arc = [[-1, 0], [-0.72, 0.72], [0, 1], [0.72, 0.72], [1, 0]];
        for (let k = 0; k < 4; k++) { const [x0, y0] = arc[k], [x1, y1] = arc[k + 1]; m.tint(lift(u + x0 * du * tip, w0, 0.02 + y0 * r * tip), lift(u + x1 * du * tip, w0, 0.02 + y1 * r * tip), lift(u + x1 * du * 0.88, w1, 0.02 + y1 * r * 0.88), lift(u + x0 * du * 0.88, w1, 0.02 + y0 * r * 0.88), c, 0.26, low); }
        if (!j) m.tint(lift(u - du * tip, 0, 0), lift(u + du * tip, 0, 0), lift(u + du * 0.75, 0, r * 1.1), lift(u - du * 0.75, 0, r * 1.1), c.clone().multiplyScalar(1.12), 0.4);
      }
    }
  } else if (style === "shingle") {
    const rows = Math.max(3, Math.round(up / 0.36)), n = Math.max(3, Math.round(wide / 0.4));
    for (let j = 0; j < rows; j++) for (let i = 0; i <= n; i++) {
      const shift = j % 2 ? 0.5 : 0, u0 = Math.max(0, (i - shift) / n + 0.012), u1 = Math.min(1, (i + 1 - shift) / n - 0.012);
      if (u1 <= u0) continue;
      const c = tone(i, j), w0 = Math.max(0, j / rows - 0.02), w1 = Math.min(1, (j + 1.12) / rows), h = 0.075 + hash(i, j, seed + 2) * 0.02;
      m.tint(lift(u0, w0, h), lift(u1, w0, h), lift(u1, w1, 0.02), lift(u0, w1, 0.02), c, 0.38, c.clone().multiplyScalar(0.9));
      m.tint(lift(u0, w0, 0), lift(u1, w0, 0), lift(u1, w0, h), lift(u0, w0, h), c.clone().multiplyScalar(0.7), 0.2);
    }
  }
}
/** Straw laid in thick rounded courses, each lapping the one below, over a deep shaggy eave. */
function thatch(m: Mesher, s: Slope, tones: THREE.Color[], seed: number) {
  const wide = s.a.distanceTo(s.b), ridge = s.d.distanceTo(s.c), up = Math.max(0.3, s.a.clone().lerp(s.b, 0.5).distanceTo(s.d.clone().lerp(s.c, 0.5))), out = s.b.clone().sub(s.a).cross(s.d.clone().sub(s.a)).normalize();
  if (out.y < 0) out.negate();
  const rows = Math.max(2, Math.round(up / 0.95)), n = Math.max(4, Math.round(wide / 0.2)), P: [number, number, number][] = [[0.05, -0.12, 0.42], [-0.02, -0.02, 0.62], [-0.035, 0.1, 0.86], [0, 0.2, 1.06], [0.16, 0.235, 1.1], [0.5, 0.2, 1], [0.86, 0.15, 0.84], [1.06, 0.1, 0.6]];
  const flip = s.b.clone().sub(s.a).cross(s.d.clone().sub(s.a)).y < 0, hipped = wide > ridge + 0.4, run = s.b.clone().sub(s.a).normalize();
  for (let j = 0; j < rows; j++) {
    const base = m.pos.length / 3;
    for (let k = 0; k < P.length; k++) for (let i = 0; i <= n; i++) {
      const u = i / n, [along, h, shade] = P[k], shag = k < 4 ? (hash(i, j, seed + 5) - 0.5) * 0.075 * (j ? 0.7 : 1.3) : 0, w = Math.max(j ? 0 : -0.05, Math.min(1, (j + along) / rows + shag / up)), puff = (noise(u * wide * 0.8, j * 7 + k * 0.3, seed) - 0.5) * 0.07, p = on(s, u, w).addScaledVector(out, h * (j ? 0.8 : 1.15) + puff - 0.02);
      // Faces run past a hip and into each other, so no corner is left open.
      if (hipped && (i === 0 || i === n)) p.addScaledVector(run, i ? 0.2 : -0.2);
      const c = tones[Math.floor(noise(u * wide * 0.5, j * 5, seed + 3) * tones.length * 0.999)].clone().multiplyScalar(shade * (1.12 + (noise(u * wide * 1.3, w * 9, seed + 4) - 0.5) * 0.3));
      m.pos.push(p.x, p.y, p.z); m.colour.push(c.r, c.g, c.b); m.gloss.push(0);
      const lean = wide > ridge + 0.4 ? (u - 0.5) * (wide - (wide - ridge) * w) : u * wide;
      m.uv.push(lean * 0.42 + seed * 0.13, (w * up + h * 0.6) * 0.34 + j * 0.37);
    }
    for (let k = 0; k < P.length - 1; k++) for (let i = 0; i < n; i++) { const a = base + k * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (flip) m.index.push(a, c, b, b, c, d); else m.index.push(a, b, c, b, d, c); }
  }
}
const along = (a: THREE.Vector3, b: THREE.Vector3, r: number, c: THREE.Color | string, gloss: number, rough = 0) => {
  const d = b.clone().sub(a), l = d.length(), g = part(rough ? new THREE.CylinderGeometry(1, 1, 1, 10, Math.max(1, Math.round(l / 0.3))) : tube(1, 1, 10), c, [0, 0, 0], [0, 0, 0], [r, l, r], gloss);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), d.normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
};

type Kit = { geo: THREE.BufferGeometry; mat: THREE.Material }[];
/** Depth levels read off a façade: openings go in, frames, posts and ledges come out. */
function facade(p: Pixels, glow: Pixels | undefined, l: number, r: number, t: number, b: number, door: number[] | undefined, gable: number) {
  const w = r - l, h = b - t, n = w * h, lev = new Int8Array(n), wallish = new Uint8Array(n), hole = new Uint8Array(n), D = p.data, far = (i: number, c: RGB) => { const a = D[i] - c[0], g = D[i + 1] - c[1], e = D[i + 2] - c[2]; return a * a + g * g + e * e; };
  const tones = palette(p, { l, r, t, b }).filter((o) => lum(o.c) > 0.25), main = tones[0]?.c ?? [200, 180, 150], second = tones[1] && tones[1].n > n * 0.14 ? tones[1].c : main;
  const dark = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y + t) * p.w + x + l) * 4, k = y * w + x; dark[k] = +(D[i] * 0.3 + D[i + 1] * 0.59 + D[i + 2] * 0.11 < 43); wallish[k] = +(far(i, main) < 2704 || far(i, second) < 1600); }
  // Only a dark patch four pixels each way is an opening; a line is ink.
  for (let y = 0; y + 4 <= h; y++) for (let x = 0; x + 4 <= w; x++) { let all = 1; for (let j = 0; j < 4 && all; j++) for (let i = 0; i < 4; i++) if (!dark[(y + j) * w + x + i]) { all = 0; break; } if (all) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) hole[(y + j) * w + x + i] = 1; }
  const lit = new Uint8Array(n);
  if (glow) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]]) if (alphaAt(glow, x + l + dx, y + t + dy) > 60) { lit[y * w + x] = 1; break; }
  const inDoor = (x: number, y: number) => !!door && x + l >= door[0] && x + l < door[0] + door[2] && y + t >= door[1] && y + t < door[1] + door[3];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; lev[k] = hole[k] ? -3 : lit[k] || inDoor(x, y) ? -1 : 0; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    if (lev[k] || wallish[k]) continue;
    let near = false;
    for (let j = -3; j <= 3 && !near; j++) for (let i = -3; i <= 3; i++) { const a = x + i, c = y + j; if (a >= 0 && c >= 0 && a < w && c < h && lev[c * w + a] < 0) { near = true; break; } }
    if (near) lev[k] = 1;
  }
  for (let y = 0; y < h; y++) for (let x = 0, s = 0; x <= w; x++) if (x === w || wallish[y * w + x] || lev[y * w + x] < 0) { if (x - s > w * 0.45) for (let q = s; q < x; q++) lev[y * w + q] = 2; s = x + 1; }
  for (let x = 0; x < w; x++) for (let y = 0, s = 0; y <= h; y++) if (y === h || wallish[y * w + x] || lev[y * w + x] < 0) { if (y - s > h * 0.4) for (let q = s; q < y; q++) lev[q * w + x] = Math.max(1, lev[q * w + x]); s = y + 1; }
  // A speck of weathering is not a moulding.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (lev[k] !== 1) continue; let kin = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, c = y + j; if (a >= 0 && c >= 0 && a < w && c < h && lev[c * w + a] > 0) kin++; } if (kin < 5) lev[k] = 0; }
  const OUT: Record<number, number> = { [-3]: -0.3, [-1]: -0.1, 0: 0, 1: 0.055, 2: 0.095 }, m = new Mesher(p.w, p.h), used = new Uint8Array(n), Y = (y: number) => (h - y) * TALL, X = (x: number) => (x - w / 2) * PX;
  const cutAt = (y: number) => (gable && y < gable ? (1 - y / gable) * (w / 2) : 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    if (used[k]) continue;
    const L = lev[k];
    let x1 = x + 1, y1 = y + 1;
    if (gable && y < gable) { const c = cutAt(y + 1); if (x + 1 < c || x > w - c) { used[k] = 1; continue; } while (x1 < w && !used[y * w + x1] && lev[y * w + x1] === L && x1 + 1 <= w - c) x1++; }
    else {
      while (x1 < w && !used[y * w + x1] && lev[y * w + x1] === L) x1++;
      grow: while (y1 < h) { for (let q = x; q < x1; q++) if (used[y1 * w + q] || lev[y1 * w + q] !== L) break grow; y1++; }
    }
    for (let j = y; j < y1; j++) for (let q = x; q < x1; q++) used[j * w + q] = 1;
    const z = OUT[L], ax = X(x), bx = X(x1), hi = Y(y), lo = Y(y1), U = l + x, V = t + y, U1 = l + x1, V1 = t + y1, back = -0.32;
    m.quad(v(ax, lo, z), v(bx, lo, z), v(bx, hi, z), v(ax, hi, z), [U, V1, U1, V1, U1, V, U, V]);
    if (L > -3) {
      m.quad(v(ax, hi, z), v(bx, hi, z), v(bx, hi, back), v(ax, hi, back), [U, V + 0.5, U1, V + 0.5, U1, V + 0.5, U, V + 0.5]);
      m.quad(v(ax, lo, back), v(bx, lo, back), v(bx, lo, z), v(ax, lo, z), [U, V1 - 0.5, U1, V1 - 0.5, U1, V1 - 0.5, U, V1 - 0.5]);
      m.quad(v(ax, lo, back), v(ax, lo, z), v(ax, hi, z), v(ax, hi, back), [U + 0.5, V1, U + 0.5, V1, U + 0.5, V, U + 0.5, V]);
      m.quad(v(bx, lo, z), v(bx, lo, back), v(bx, hi, back), v(bx, hi, z), [U1 - 0.5, V1, U1 - 0.5, V1, U1 - 0.5, V, U1 - 0.5, V]);
    }
  }
  // The plainest stretch of wall, to clothe the sides and back with.
  let plain = [0, Math.min(6, w)], run = 0;
  for (let x = 0; x <= w; x++) { let clear = x < w; for (let y = Math.max(0, gable); y < h && clear; y++) if (lev[y * w + x] < 0) clear = false; if (clear) run++; else { if (run > plain[1] - plain[0]) plain = [x - run, x]; run = 0; } }
  return { m, plain: [l + plain[0], l + plain[1]] as [number, number], openings: hole, w, h };
}

/** Warm light behind every opening, where the art has no lit frame of its own. */
function lamplight(p: Pixels, glow: Pixels | undefined, holes: { l: number; t: number; w: number; h: number; mask: Uint8Array }[]) {
  const data = new Uint8ClampedArray(p.w * p.h * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  if (glow) for (let i = 0; i < data.length; i += 4) if (glow.data[i + 3] > 60) { data[i] = 255; data[i + 1] = 176; data[i + 2] = 84; }
  if (!glow) for (const o of holes) for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.mask[y * o.w + x]) { const i = ((y + o.t) * p.w + x + o.l) * 4; data[i] = 235; data[i + 1] = 140; data[i + 2] = 58; }
  return { w: p.w, h: p.h, data };
}
const ROUND = /hut-house|rondavel|house-round|house-dome|steppe-tent|camp-felt|camp-dome|inuit|snow|globe|beehive|shona|zulu|dome-0|san-small|mbuti|tholos|cone|brush/;
const TENT = /camp-(leather|canvas|goat)|black-tent|pastoral-tent|house-tent|tipi|shelter-hide/;
const kits = new Map<string, Kit>();
export const lampLit = new Set<THREE.MeshStandardMaterial>();

function* build(sprite: string, place: Pick<Place, "w" | "h">, art: Pixels, glowArt: Pixels | undefined): Generator<void, Kit> {
  const model = buildingModel(sprite) as unknown as { anchor: number[]; door?: number[]; roof: string; roofMaterial: string; bounds: number[]; label: string }, seed = seedOf(sprite) % 9999, box = bounds(art), p = bleed(unline(art)), kit: Kit = [];
  const canvas = painted(p);
  yield;
  const map = paintTexture(canvas), relief = reliefTexture(p, 1.1), deep = Math.max(1.6, place.h - 0.15);
  const skin = (night?: THREE.Texture, o = {}) => { const m = clay({ map, normal: relief, rough: 0.66, veil: true, emissive: night, ...o }); if (night) lampLit.add(m); return m; };
  const middle = (box.l + box.r) / 2 - model.anchor[0], base = Math.min(box.b, Math.max(model.anchor[1], box.b - 4)) - 1;
  if (ROUND.test(sprite)) {
    const night = paintTexture(painted(bleed(lamplight(p, glowArt, []), true))), g = revolve(art, PX * 0.94, 36, 1)!;
    const k = Math.min(1, deep / ((box.r - box.l) * PX));
    g.scale(1, 0.9, Math.max(0.8, k)).translate(middle * PX, 0, -deep / 2);
    return [{ geo: g, mat: skin(night, { double: true }) }];
  }
  if (TENT.test(sprite)) {
    const g = plump(art, PX, deep * 0.94, 2)!;
    return [{ geo: g.translate(middle * PX, 0, -deep / 2), mat: skin(undefined, { double: true }) }];
  }
  yield;
  const glowBox = glowArt && bounds(glowArt), door = model.door, lit = glowBox && glowBox.b > 0 ? glowBox.t : 1e9, firstOpening = lit > box.t + 34 ? Math.min(lit, door ? door[1] : 1e9) : door ? door[1] : 1e9, flat = /slate|tile|shingle|thatch|reed|kawara|giwa|terracotta/.test(model.roofMaterial) ? 0 : +(model.roof === "flat" || /^(tar|earth|lead)$/.test(model.roofMaterial)) + 2 * +(model.roofMaterial === "flat");
  const r = read(art, base, firstOpening < 1e9 ? firstOpening : -1, flat), tone = (b: Band): THREE.Color[] => { const all = palette(p, { l: r.wall.l, r: r.wall.r, t: b.top + 2, b: Math.max(b.top + 4, b.eave - 2) }, 22).filter((o) => lum(o.c) > 0.13).slice(0, 4); const own = (all.length ? all : [{ c: [150, 110, 80] as RGB, n: 1 }]).map((o) => toy(o.c, Math.max(...o.c) - Math.min(...o.c) < 56 ? 0.82 : 1.22, 1.03)), sum = all.reduce((q, o) => q + o.n, 0) || 1, mean = own.reduce((q, c, i) => q.add(c.clone().multiplyScalar((all[i]?.n ?? 1) / sum)), new THREE.Color(0, 0, 0)); return own.map((c) => c.lerp(mean, 0.62)); };
  const drawn = tone(r.bands[r.bands.length - 1])[0].getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace), straw = drawn.h > 0.075 && drawn.h < 0.17 && drawn.s > 0.25, style = straw && /giwa|kawara|grey-tile|tar|flat/.test(model.roofMaterial) && r.roof !== "flat" ? "thatch" : r.roof !== "flat" && styleOf(model.roofMaterial) === "sheet" ? (r.over > 0.1 ? "shingle" : "rib") : styleOf(model.roofMaterial), east = /kawara|giwa|grey-tile/.test(model.roofMaterial) || /eastasian|japanese|chinese|korean|sinitic|machiya|asian-arcade/.test(sprite), hard = new Mesher(), soft = new Mesher(), roof = (q: Slope, tones: THREE.Color[], n: number) => (style === "thatch" ? thatch(soft, q, tones, n) : cover(hard, q, style, tones, n)), parts: THREE.BufferGeometry[] = [], walls = new Mesher(p.w, p.h), holes: Parameters<typeof lamplight>[2] = [];
  const halls = r.bands.length, x0 = ((r.wall.l + r.wall.r) / 2 - model.anchor[0]) * PX, W = (r.wall.r - r.wall.l) * PX;
  for (const [i, b] of r.bands.entries()) {
    // The drawing leans depth into height, so a hall drawn higher stands further back.
    const front = -0.06 - (halls > 1 ? Math.min(place.h - 2.6, ((base - b.base) * PX) * 0.72) : 0), depth = halls > 1 ? Math.min(3.4, place.h * 0.34) : deep, gable = r.roof === "front" ? r.peak : 0;
    const top = b.eave - gable, f = facade(p, glowArt, r.wall.l, r.wall.r, top, b.base, i === halls - 1 || halls === 1 ? door : undefined, gable), H = (b.base - b.eave) * TALL, back = front - depth;
    f.m.pos.forEach((_, k) => { if (k % 3 === 0) f.m.pos[k] += x0; if (k % 3 === 2) f.m.pos[k] += front; });
    kit.push({ geo: f.m.build(), mat: null as never });
    holes.push({ l: r.wall.l, t: top, w: f.w, h: f.h, mask: f.openings });
    yield;
    const [pl, pr] = f.plain, strip = (a: THREE.Vector3, c: THREE.Vector3) => {
      const len = a.distanceTo(c), n = Math.max(1, Math.round(len / Math.max(0.35, (pr - pl) * PX)));
      for (let k = 0; k < n; k++) { const q = a.clone().lerp(c, k / n), s = a.clone().lerp(c, (k + 1) / n), [u0, u1] = k % 2 ? [pr - 1, pl + 1] : [pl + 1, pr - 1]; walls.quad(q, s, v(s.x, H, s.z), v(q.x, H, q.z), [u0, b.base, u1, b.base, u1, b.eave + 2, u0, b.eave + 2]); }
    };
    const L = x0 - W / 2, R = x0 + W / 2;
    strip(v(R, 0, front), v(R, 0, back)); strip(v(L, 0, back), v(L, 0, front)); strip(v(R, 0, back), v(L, 0, back));
    yield;
    const tones = tone(b), o = Math.max(0.24, Math.min(0.6, r.over + 0.12)), rh = (b.eave - b.top) * PX;
    if (r.roof === "flat" || r.roof === "none") {
      const lip = 0.24, wallTone = toy(palette(p, { l: r.wall.l, r: r.wall.r, t: b.eave, b: b.eave + 14 })[0]?.c ?? [220, 200, 170], 1.08, 1.06);
      walls.quad(v(L, H - 0.02, front), v(R, H - 0.02, front), v(R, H - 0.02, back), v(L, H - 0.02, back), [r.wall.l + 3, b.eave - 4, r.wall.r - 3, b.eave - 4, r.wall.r - 3, b.top + 4, r.wall.l + 3, b.top + 4]);
      for (const [w, d, x, z] of [[W + 0.16, 0.26, x0, front - 0.06], [W + 0.16, 0.26, x0, back + 0.06], [0.26, depth, L + 0.06, (front + back) / 2], [0.26, depth, R - 0.06, (front + back) / 2]]) parts.push(part(block(w, lip, d, 0.3), wallTone, [x, H + lip / 2 - 0.06, z], [0, 0, 0], 1, 0.2, wallTone.clone().multiplyScalar(1.12)));
      continue;
    }
    if (r.roof === "front") {
      const rise = gable * TALL, y = H + 0.02, pitch = rise / (W / 2), e = H - o * pitch, F = front + 0.34, K = back - 0.2, top2 = v(x0, y + rise + 0.05, F), topB = v(x0, y + rise + 0.05, K);
      roof({ a: v(L - o, e, K), b: v(L - o, e, F), c: top2, d: topB, sag: east ? 0.12 : 0, flick: 0 }, tones, seed);
      roof({ a: v(R + o, e, F), b: v(R + o, e, K), c: topB, d: top2, sag: east ? 0.12 : 0, flick: 0 }, tones, seed + 1);
      parts.push(along(topB.clone().add(v(0, 0.06, -0.05)), top2.clone().add(v(0, 0.06, 0.05)), style === "thatch" ? 0.2 : 0.12, tones[0].clone().multiplyScalar(0.95), 0.3));
      for (const s of [-1, 1]) parts.push(along(v(x0 + s * (W / 2 + o), e - 0.02, F + 0.02), v(x0, y + rise, F + 0.02), 0.075, tones[1 % tones.length].clone().multiplyScalar(1.1), 0.3));
      continue;
    }
    const strawed = style === "thatch", pitch = Math.min(style === "thatch" ? 1.25 : 0.95, Math.max(0.5, (rh * 0.62) / (depth / 2))), rise = pitch * (depth / 2 + o), hip = r.roof === "hip", e = H - 0.06, zf = front + o, zb = back - o, zm = (front + back) / 2, xl = L - o, xr = R + o, half = hip ? Math.max(0.3, (r.ridge * (W + o * 2)) / 2) : W / 2 + o * 0.8, y = e + rise, A = v(xl, e, zf), B = v(xr, e, zf), C = v(xr, e, zb), D = v(xl, e, zb), P = v(x0 - half, y, zm), Q = v(x0 + half, y, zm), sag = strawed ? -rise * 0.05 : east ? rise * 0.13 : 0, flick = east && style !== "thatch" ? 0.16 : 0;
    roof({ a: A, b: B, c: Q, d: P, sag, flick }, tones, seed);
    yield;
    roof({ a: C, b: D, c: P, d: Q, sag, flick }, tones, seed + 1);
    if (hip) { roof({ a: B, b: C, c: Q, d: Q, sag, flick }, tones, seed + 2); roof({ a: D, b: A, c: P, d: P, sag, flick }, tones, seed + 3); }
    else for (const s of [-1, 1]) { const x = s > 0 ? R : L, g0 = v(x, H, front), g1 = v(x, H, back), g2 = v(x, H + (depth / 2) * pitch * 0.98, zm), m = walls.pos.length / 3; for (const q of [s > 0 ? g0 : g1, s > 0 ? g1 : g0, g2]) walls.pos.push(q.x, q.y, q.z); for (const [a, c] of [[pl + 1, b.eave + 3], [pr - 1, b.eave + 3], [(pl + pr) / 2, b.eave + 2]]) walls.uv.push(a / p.w, 1 - c / p.h); walls.index.push(m, m + 1, m + 2); }
    const cap = tones[tones.length > 2 ? 2 : 0].clone(), fat = style === "thatch" ? 0.24 : 0.13;
    if (style === "thatch") {
      // The ridge: a saddle of straw pegged down with hazel rods.
      const saddle = tones.map((t) => t.clone().multiplyScalar(1.06)), low = 0.46;
      for (const z of [-1, 1]) thatch(soft, z < 0 ? { a: v(x0 + half + 0.06, y - low * pitch + 0.17, zm - low), b: v(x0 - half - 0.06, y - low * pitch + 0.17, zm - low), c: v(x0 - half, y + 0.16, zm), d: v(x0 + half, y + 0.16, zm), sag: 0, flick: 0 } : { a: v(x0 - half - 0.06, y - low * pitch + 0.17, zm + low), b: v(x0 + half + 0.06, y - low * pitch + 0.17, zm + low), c: v(x0 + half, y + 0.16, zm), d: v(x0 - half, y + 0.16, zm), sag: 0, flick: 0 }, saddle, seed + 9 + z);
      const n = Math.max(2, Math.round((half * 2) / 0.5)), rod = "#6b4526", at = (k: number, t: number) => v(x0 - half + (k / n) * half * 2, y + 0.34 - t * low * pitch, zm + t * low + 0.1);
      for (let k = 0; k < n; k++) { parts.push(along(at(k, 0.25), at(k + 1, 0.95), 0.022, rod, 0.2), along(at(k, 0.95), at(k + 1, 0.25), 0.022, rod, 0.2)); }
      parts.push(along(at(0, 0.25), at(n, 0.25), 0.026, rod, 0.2), along(at(0, 0.95), at(n, 0.95), 0.026, rod, 0.2));
    } else parts.push(along(P.clone().add(v(-0.05, 0.08, 0)), Q.clone().add(v(0.05, 0.08, 0)), fat, cap, 0.4));
    if (hip && style !== "thatch") for (const [from, to] of [[A, P], [B, Q], [C, Q], [D, P]]) { let last = from.clone().add(v(0, flick + 0.06, 0)); for (let k = 1; k <= 4; k++) { const t = k / 4, q = from.clone().lerp(to, t); q.y += 0.08 - sag * Math.sin(Math.PI * t) + flick * (1 - t) ** 2; parts.push(along(last, q, 0.085, cap, 0.4)); last = q; } }
    if (east && style !== "thatch") for (const q of [P, Q]) parts.push(part(ball(10, 8), cap, [q.x, q.y + 0.2, q.z], [0, 0, 0], [0.13, 0.22, 0.16], 0.4));
    if (east || /timber|wood/.test(sprite)) { const wood = "#6a4028"; for (let k = 0, n = Math.max(3, Math.round(W / 1.05)); k <= n; k++) parts.push(part(block(0.1, 0.12, o + 0.2, 0.3), wood, [L + 0.08 + (k / n) * (W - 0.16), H - 0.1, front + o * 0.4], [0, 0, 0], 1, 0.2)); }
    if (i === 0) for (const s of r.spikes) {
      const sw = (s.r - s.l) * PX * (s.r - s.l < 22 ? 0.72 : 1), sh = (s.b - s.t) * TALL * 0.8 + 0.5, cx = ((s.l + s.r) / 2 - model.anchor[0]) * PX, tone = toy(palette(p, { l: s.l, r: s.r, t: s.t, b: s.b })[0]?.c ?? [170, 90, 70], 1.15, 1.08), z = zm + 0.1;
      if (sw > 1.3) { const g = revolve(art, PX, 20, 1, s); if (g) { g.scale(1, 0.95, 1).translate(cx, y - 0.7, z); kit.push({ geo: g, mat: null as never }); parts.push(part(tube(1, 1, 20), tone, [cx, y - 1, z], [0, 0, 0], [sw * 0.46, 1, sw * 0.46], 0.2)); continue; } }
      const cw = Math.min(1.1, Math.max(0.42, sw * 0.86)), cd = Math.min(0.72, cw * 0.95), brick = palette(p, { l: s.l, r: s.r, t: s.t, b: s.b }).find((o) => lum(o.c) > 0.24)?.c ?? [168, 96, 74], clayed = toy(brick, 1.15, 1.06), y0 = y - 0.55, rows = Math.max(3, Math.round(sh / 0.17));
      if (s.t > box.t + 1 || sw < 1.6) {
        parts.push(part(block(cw * 0.94, sh, cd * 0.94, 0.05), clayed.clone().multiplyScalar(0.62), [cx, y0 + sh / 2, z]));
        for (let q = 0; q < rows; q++) for (let k = 0; k < 2; k++) for (const face of [-1, 1]) { const by = y0 + ((q + 0.5) / rows) * sh, sx = (q % 2 ? 0.25 : -0.25) * 0.5, c = clayed.clone().multiplyScalar(0.86 + hash(q, k + face, seed) * 0.34); parts.push(part(block(cw * 0.46, (sh / rows) * 0.84, 0.08, 0.3), c, [cx + (k - 0.5) * cw * 0.5 + sx * cw * 0.12, by, z + face * cd * 0.46], [0, 0, 0], 1, 0.12), part(block(0.08, (sh / rows) * 0.84, cd * 0.46, 0.3), c, [cx + face * cw * 0.46, by, z + (k - 0.5) * cd * 0.5], [0, 0, 0], 1, 0.12)); }
        parts.push(part(block(cw * 1.2, 0.12, cd * 1.24, 0.3), "#cfc4b2", [cx, y0 + sh, z], [0, 0, 0], 1, 0.2), part(block(cw * 1.06, 0.1, cd * 1.1, 0.3), clayed, [cx, y0 + sh + 0.1, z], [0, 0, 0], 1, 0.2));
        for (let k = 0, n = cw > 0.62 ? 2 : 1; k < n; k++) { const px = cx + (n > 1 ? (k - 0.5) * cw * 0.5 : 0); parts.push(part(tube(0.86, 1, 14), "#cf7a52", [px, y0 + sh + 0.27, z], [0, 0, 0], [0.12, 0.28, 0.12], 0.3, "#e59a6c"), part(ring(0.22, 14), "#dd8a5e", [px, y0 + sh + 0.41, z], [Math.PI / 2, 0, 0], 0.105, 0.3), part(tube(1, 1, 12), "#241a1c", [px, y0 + sh + 0.405, z], [0, 0, 0], [0.075, 0.03, 0.075], 0)); }
      } else parts.push(part(block(sw * 0.86, sh, Math.min(0.7, sw), 0.12), tone.clone().multiplyScalar(0.92), [cx, y0 + sh / 2, z], [0, 0, 0], 1, 0.15, tone));
    }
  }
  yield;
  // Ground a building on a low footing.
  const low = palette(p, { l: r.wall.l, r: r.wall.r, t: base - 5, b: base }, 30).find((o) => lum(o.c) > 0.34)?.c ?? [152, 146, 136], foot = toy(low, 0.5, 1.02).lerp(new THREE.Color("#a49c8f"), 0.4), F = halls > 1 ? place.h - 0.2 : deep;
  parts.push(part(block(W + 0.22, 0.24, F + 0.16, 0.25), foot, [x0, 0.02, -F / 2], [0, 0, 0], 1, 0.15));
  if (halls > 1) { const court = new THREE.Color("#d8cfbd"), tones = tone(r.bands[halls - 1]); parts.push(part(block(W, 0.1, F, 0.1), court, [x0, 0.12, -F / 2], [0, 0, 0], 1, 0.2)); for (const s of [-1, 1]) { const x = x0 + s * (W / 2 - 0.2); parts.push(part(block(0.4, 2.2, F * 0.66, 0.1), "#f2ead8", [x, 1.1, -F / 2], [0, 0, 0], 1, 0.15)); roof({ a: v(x - 0.65, 2.1, -F * 0.84), b: v(x - 0.65, 2.1, -F * 0.16), c: v(x, 2.6, -F * 0.16), d: v(x, 2.6, -F * 0.84), sag: 0, flick: 0 }, tones, seed + 7); roof({ a: v(x + 0.65, 2.1, -F * 0.16), b: v(x + 0.65, 2.1, -F * 0.84), c: v(x, 2.6, -F * 0.84), d: v(x, 2.6, -F * 0.16), sag: 0, flick: 0 }, tones, seed + 8); parts.push(along(v(x, 2.68, -F * 0.86), v(x, 2.68, -F * 0.14), 0.12, tones[0], 0.4)); } }
  if (door) { const cx = (door[0] + door[2] / 2 - model.anchor[0]) * PX, w = door[2] * PX; parts.push(part(block(w + 0.4, 0.14, 0.42, 0.3), foot.clone().multiplyScalar(1.12), [cx, 0.06, 0.16], [0, 0, 0], 1, 0.2)); }
  yield;
  const night = paintTexture(painted(lamplight(p, glowArt, holes))), wallMat = skin(night);
  for (const k of kit) k.mat = wallMat;
  if (!walls.empty) kit.push({ geo: walls.build(), mat: skin(undefined, { double: true }) });
  if (!hard.empty) parts.push(hard.build());
  if (!soft.empty) kit.push({ geo: soft.build(), mat: thatchSkin() });
  kit.push({ geo: join(parts), mat: trim() });
  return kit;
}

/** A building's model, origin at the middle of its front edge. */
export function* house(place: Place, art: Pixels, glow: Pixels | undefined): Generator<void, THREE.Group> {
  const key = `${place.sprite.replace(/-(north|east|west)$/, "")}:${place.w}x${place.h}`;
  let kit = kits.get(key);
  if (!kit) kits.set(key, (kit = yield* build(place.sprite, place, art, glow)));
  const g = new THREE.Group();
  for (const k of kit) { const m = new THREE.Mesh(k.geo, k.mat); m.castShadow = m.receiveShadow = true; g.add(m); }
  g.position.set(place.x + place.w / 2, 0, place.y + place.h);
  return g;
}
