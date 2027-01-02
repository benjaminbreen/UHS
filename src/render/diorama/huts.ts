import * as THREE from "three";
import { ball, cone, part, ring, tube } from "./clay";
import type { Site } from "./assemble";
import { block, C, dim, Face, v, walling, type Finish, type Works } from "./kit";
import { door3 } from "./openings";
import { dome, roof } from "./roofs";
import { PALM, REED, STRAW, TURF } from "./traditions";

const STRAWS = [STRAW[1], STRAW[0], STRAW[2]], round = (t: number) => Math.sqrt(Math.max(0, 1 - t * t)), WOOD = "#7a5638";
/** A ring wall, smooth or built of something, left open where the way in is. */
function drum(w: Works, R: number, h: number, finish: Finish, tone: string, flat = 1, bands: [number, number, string][] = [], zoom = 0) {
  const s = w.sheet(finish), n = 40, rows = [0, 0.35, ...bands.flatMap(([a, b]) => [a - 0.001, a, b, b + 0.001]), h - 0.3, h].filter((y) => y >= 0 && y <= h).sort((a, b) => a - b);
  s.net(n, rows.length - 1, (i, j) => { const a = -(i / n) * Math.PI * 2, y = rows[j], b = bands.find(([p, q]) => y >= p && y <= q), k = (y < 0.01 ? 0.62 : 1) * (y > h - 0.01 ? 0.68 : 1), r = R * (1 + zoom * Math.sin((y / h) * Math.PI)); return { p: v(Math.cos(a) * r, y, Math.sin(a) * r * flat), uv: [(i / n) * Math.PI * 2 * R, y], c: C(b ? b[2] : tone).multiplyScalar(k) }; });
}
/** The front of a round wall, as a flat face to hang a door on. */
const brow = (R: number, x = 0, W = 1.2) => { const z = Math.sqrt(Math.max(0.01, R * R - x * x)) - 0.05; return new Face(v(x - W / 2, 0, z), v(x + W / 2, 0, z), 0, 2); };
const crossed = (w: Works, R: number, y: number, H: number, n: number, c: string, out = 0.3, flat = 1) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + w.r(i, 3) * 0.2; w.rod(v(Math.cos(a) * R, y, Math.sin(a) * R * flat), v(-Math.cos(a) * out, y + H * (1 + out * 0.5), -Math.sin(a) * out * flat), 0.035, c, { sides: 5, end: 0.022 }); } };
function rondavel(w: Works, t: Site, o: { wall: Finish; tone: string; bands?: [number, number, string][]; h?: number; pitch?: number; over?: number; posts?: boolean; courses?: number; top?: string; tones?: string[]; plinth?: string; door?: "plank" | "curtain" | "open"; cloth?: string }) {
  const R = Math.min(t.W, t.D * 1.2) / 2 - 0.62, flat = Math.min(1, (t.D / 2 - 0.5) / R), h = o.h ?? 1.88 + w.r(22) * 0.16, over = o.over ?? 0.5, H = (o.pitch ?? 0.98) * R * (0.92 + w.r(23) * 0.16) + 0.2;
  if (o.plinth) { w.add(part(tube(1, 1.03, 34), dim(o.plinth, 0.8), [0, 0.1, 0], [0, 0, 0], [R + 0.28, 0.26, (R + 0.28) * flat], 0.12, o.plinth)); }
  drum(w, R, h, o.wall, o.tone, flat, o.bands ?? []);
  door3(w, brow(R * flat + 0.02), 0.6, 0.12, o.door ?? "plank", { frame: WOOD, leaf: "#8a6242" }, { W: 0.86, H: 1.55, cloth: o.cloth });
  if (o.posts) for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.22; if (Math.abs(Math.sin(a) - 1) < 0.05) continue; w.rod(v(Math.cos(a) * (R + over - 0.12), 0, Math.sin(a) * (R + over - 0.12) * flat), v(Math.cos(a) * (R + over - 0.12), h - 0.1, Math.sin(a) * (R + over - 0.12) * flat), 0.055, WOOD, { sides: 7 }); }
  // Steep and full, falling in courses, with a tight knot of straw at the peak.
  dome(w, 0, h - 0.2, 0, R + over, H + 0.35, { finish: "thatch", tones: o.tones ?? STRAWS, line: (q) => (1 - q) ** 0.94 + 0.035, flat, rows: 22, courses: o.courses ?? (w.r(26) > 0.55 ? 5 : 4), lip: 0.34 });
  const top = h + H + 0.1; w.add(part(ball(12, 9), STRAW[2], [0, top, 0], [0, 0, 0], [0.24, 0.26, 0.24], 0.1, STRAW[1])); w.rod(v(0, top, 0), v(0, top + 0.42, 0), 0.05, o.top ?? WOOD, { end: 0.02 }); for (const y of [top - 0.12, top + 0.1]) w.add(part(ring(0.2, 12), "#7a5a34", [0, y, 0], [Math.PI / 2, 0, 0], 0.2, 0.1));
}
/** A felt tent on a lattice: low wall, shallow crown, ropes and a painted door. */
function ger(w: Works, t: Site, o: { felt: string; trim: string; door: string; band?: string; y?: number; k?: number }) {
  const R = (Math.min(t.W, t.D) / 2 - 0.22) * (o.k ?? 1), h = Math.min(1.5, R * 0.95), y = o.y ?? 0;
  const lift = (g: () => void) => { const a = w.sheet("cloth").pos.length; g(); const s = w.sheet("cloth"); if (y) for (let i = a + 1; i < s.pos.length; i += 3) s.pos[i] += y; };
  lift(() => drum(w, R, h, "cloth", o.felt, 1, [[h * 0.72, h * 0.94, o.trim]]));
  dome(w, 0, y + h - 0.04, 0, R + 0.06, R * 0.62, { finish: "cloth", tones: [o.felt, dim(o.felt, 0.94).getStyle(), o.felt], line: (q) => 1 - q ** 1.25 * 0.86, rows: 8 });
  const top = y + h + R * 0.58; w.add(part(ring(0.16, 20), "#b5502c", [0, top, 0], [Math.PI / 2, 0, 0], R * 0.17, 0.3), part(tube(1, 1, 18), "#2a2024", [0, top - 0.02, 0], [0, 0, 0], [R * 0.15, 0.04, R * 0.15])); for (let i = 0; i < 4; i++) w.beam(v(Math.cos(i * 0.785) * R * 0.17, top + 0.03, Math.sin(i * 0.785) * R * 0.17), v(-Math.cos(i * 0.785) * R * 0.17, top + 0.03, -Math.sin(i * 0.785) * R * 0.17), 0.03, 0.03, "#b5502c", v(0, 1, 0));
  for (const q of [0.3, 0.62]) w.add(part(ring(0.012, 40), "#8a6a44", [0, y + h * q, 0], [Math.PI / 2, 0, 0], R + 0.025, 0.1)); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; w.rod(v(Math.cos(a) * (R + 0.08), y + h, Math.sin(a) * (R + 0.08)), v(Math.cos(a) * R * 0.2, top - 0.02, Math.sin(a) * R * 0.2), 0.014, "#8a6a44", { sides: 4 }); }
  const f = brow(R + 0.03); door3(w, f, 0.6, y + 0.04, "double", { frame: o.door, leaf: o.band ?? "#d9853a" }, { W: 0.78, H: Math.min(1.2, h - 0.14) });
}
/** Hides or bark laid over a cone of poles whose ends stand out at the top. */
function cone3(w: Works, t: Site, o: { finish: Finish; tones: string[]; bands?: string[]; h?: number; poles?: number; door?: string }) {
  const R = Math.min(t.W, t.D) / 2 - 0.2, H = (o.h ?? R * 2.05) * (0.94 + w.r(92) * 0.12), s = w.sheet(o.finish);
  const rows = 12, n = 56, door = Math.min(0.48, R * 0.41), head = Math.min(H * 0.5, 1.35), gap = Math.asin(door / R);
  const angle = Math.atan2(t.door, t.D / 2), warm = w.r(96) * 0.2, tones = o.tones.map(c => dim(c, 0.91 + warm));
  const hem = (q: number) => gap * Math.max(0, 1 - (q * H / head) ** 2.5);
  const point = (u: number, q: number, edge = 0) => {
    const a = angle + hem(q) + u * (Math.PI * 2 - 2 * hem(q)), crease = Math.cos(u * Math.PI * 28);
    const r = R * (1 - q * 0.93) * (1 + crease * 0.024) - 0.048 * Math.sin(q * Math.PI) + edge;
    return v(Math.sin(a) * r, H * q, Math.cos(a) * r);
  };
  const at = (j: number) => j <= 5 ? j * head / (5 * H) : head / H + (j - 5) / (rows - 5) * (1 - head / H);
  s.net(n, rows, (i, j) => {
    const q = at(j), band = o.bands && (j === 0 ? o.bands[0] : j > rows - 2 ? o.bands[1] : undefined);
    const p = point(i / n, q), fold = i % 4 === 0 ? 0.83 : 1, foot = j === 0 ? 0.54 : j === 1 ? 0.87 : 1;
    return { p, uv: [(i / n) * R * 4.2, q * H], c: (band ? C(band) : tones[((i % n) >> 2) % tones.length].clone()).multiplyScalar(fold * foot * (1 + 0.08 * q)) };
  });
  // A recessed opening between the two rolled edges, laced shut above the entrance.
  s.net(4, 5, (i, j) => {
    const q = at(j), p = point(1, q).lerp(point(0, q), i / 4);
    p.x -= Math.sin(angle) * 0.16 * Math.sin(i * Math.PI / 4);
    p.z -= Math.cos(angle) * 0.16 * Math.sin(i * Math.PI / 4);
    return { p, uv: [i / 4, q * H], c: C("#241b1d").lerp(C("#75422c"), (1 - j / 5) * Math.sin(i * Math.PI / 4)) };
  });
  for (const e of [0, 1]) {
    const c = tones[e % tones.length];
    s.net(4, 5, (i, j) => {
      const a = i * Math.PI / 4, b = Math.sin(a);
      const p = point(e + (i / 4 - e) * (0.05 - j * 0.005), at(j), 0.02 + 0.08 * b);
      return { p, uv: [0.08 * i, at(j) * H], c: c.clone().multiplyScalar((0.68 + 0.53 * b) * (j ? 1 : 0.65)) };
    });
  }
  for (let j = 5; j < rows; j++) {
    const q = at(j);
    w.rod(point(0, q, 0.01), point(0, at(j + 1), 0.01), 0.023, "#6c4632", { sides: 5 });
    w.rod(point(0.988, q, 0.024), point(0.012, q, 0.024), 0.016, "#e0bf8e", { sides: 5 });
  }
  for (let i = 1; i < 11; i++) {
    const p = point((i + w.r(i, 98) * 0.4) / 11, 0, 0.035), k = 0.075 + w.r(i, 99) * 0.068;
    w.add(part(ball(7, 5), "#827368", [p.x, k * 0.34, p.z], [0.14, i * 2.4, 0.12], [k, k * 0.68, k * 1.36], 0.13, "#ad9782"));
  }
  crossed(w, R * 0.08, H * 0.98, H * 0.16, o.poles ?? 8, WOOD, R * 0.2);
  w.add(part(ring(0.22, 12), "#6f432c", [0, H, 0], [Math.PI / 2, 0, 0], R * 0.079, 0.18));
  if (o.bands) for (let i = 0; i < 7; i++) {
    const u = (i + 0.5) / 7, p = point(u, 0.36, 0.018);
    w.add(part(ball(9, 6), o.bands[i % o.bands.length], p.toArray(), [-Math.atan2(R, H), angle + u * Math.PI * 2, 0], [0.16, 0.16, 0.035], 0.1));
  }
}
/** Cloth slung low on poles and staked out with ropes. */
function awninged(w: Works, t: Site, tones: string[], tall: number, open = true) {
  const W = t.W - 1, D = t.D - 1, s = w.sheet("cloth"), nu = 18, nv = 10, poles = Math.max(2, Math.round(W / 2)), at = (u: number, q: number) => { const x = (u - 0.5) * W, z = (0.5 - q) * D, peak = Math.abs(((u * poles) % 1) - 0.5) * 2, h = tall * (0.66 + 0.34 * (1 - peak) ** 1.4) * Math.sin(Math.PI * Math.min(1, Math.max(0.0, 0.12 + q * 0.8))) ** 0.7 * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.94 + 0.03))) ** 0.35); return v(x, Math.max(0.05, h), z); };
  s.net(nu, nv, (i, j) => { const p = at(i / nu, j / nv); return { p, uv: [(i / nu) * W, (j / nv) * D], c: C(tones[Math.floor((i / nu) * 7) % tones.length]).multiplyScalar(j < 1 ? 0.8 : 1) }; });
  for (let i = 0; i < poles; i++) { const x = ((i + 0.5) / poles - 0.5) * W; w.rod(v(x, 0, 0), v(x, tall * 1.02, 0), 0.045, WOOD, { sides: 6 }); w.rod(v(x, 0, D / 2 - 0.1), v(x, tall * 0.62, D / 2 - 0.3), 0.04, WOOD, { sides: 6 }); }
  for (let i = 0; i <= poles; i++) for (const e of [-1, 1]) { const x = (i / poles - 0.5) * W; w.rod(at(i / poles, e > 0 ? 0.02 : 0.98).add(v(0, 0.03, 0)), v(x * 1.05, 0, e * (D / 2 + 0.42)), 0.014, "#d9c8a0", { sides: 4 }); w.rod(v(x * 1.05, -0.04, e * (D / 2 + 0.42)), v(x * 1.07, 0.14, e * (D / 2 + 0.46)), 0.022, WOOD, { sides: 5 }); }
  if (open) { for (const [i, c] of ["#b8402f", "#2f6f8a", "#d9a03a"].entries()) w.box(W * 0.22, 0.05, D * 0.36, (i - 1) * W * 0.27, 0.04, D * 0.1, c); w.box(0.5, 0.36, 0.4, W * 0.3, 0.2, -D * 0.12, "#8a5a3a"); }
}
/** A long barrel of bark or thatch over bent poles. */
function barrel(w: Works, t: Site, o: { finish: Finish; tones: string[]; h: number; hoops?: string; vents?: boolean; door?: "plank" | "curtain" | "open"; line?: (a: number) => number }) {
  const W = t.W - 0.5, D = t.D - 0.4, s = w.sheet(o.finish), nu = Math.round(W / 0.4), nv = 14;
  s.net(nu, nv, (i, j) => { const a = (j / nv) * Math.PI, k = (o.line ?? (() => 1))(a), y = Math.sin(a) ** 0.72 * o.h * k; return { p: v((i / nu - 0.5) * W, y, Math.cos(a) * D * 0.5), uv: [(i / nu) * W, (j / nv) * (D + o.h)], c: C(o.tones[(i + ((j >> 2) * 3)) % o.tones.length]).multiplyScalar(j === 0 || j === nv ? 0.62 : 0.92 + w.r(i, j) * 0.12) }; });
  for (const e of [-1, 1]) { const x = (e * W) / 2, p = Array.from({ length: nv + 1 }, (_, j) => { const a = (j / nv) * Math.PI; return v(x, Math.sin(a) ** 0.72 * o.h, Math.cos(a) * D * 0.5); }); s.quad(e > 0 ? p : [...p].reverse(), C(o.tones[0]).multiplyScalar(0.8), (e > 0 ? p : [...p].reverse()).map((q) => [q.z, q.y] as [number, number]), p.map(() => 1), v(e, 0, 0)); }
  if (o.hoops) for (let i = 0, n = Math.round(W / 0.95); i <= n; i++) { const x = (i / n - 0.5) * W; let last: THREE.Vector3 | undefined; for (let j = 0; j <= 12; j++) { const a = (j / 12) * Math.PI, p = v(x, Math.sin(a) ** 0.72 * o.h + 0.03, Math.cos(a) * (D * 0.5 + 0.03)); if (last) w.rod(last, p, 0.03, o.hoops, { sides: 5 }); last = p; } }
  if (o.vents) for (let i = 0, n = Math.max(1, Math.round(W / 3.2)); i < n; i++) { const x = ((i + 0.5) / n - 0.5) * W; w.box(0.6, 0.06, 0.5, x, o.h + 0.02, 0, "#2a2024"); w.box(0.66, 0.05, 0.6, x, o.h + 0.2, 0.05, WOOD, { rot: [0.3, 0, 0] }); }
  door3(w, new Face(v(t.door - 0.6, 0, D / 2 - 0.02), v(t.door + 0.6, 0, D / 2 - 0.02), 0, 2), 0.6, 0.02, o.door ?? "plank", { frame: WOOD, leaf: "#8a6242" }, { W: 0.9, H: Math.min(1.5, o.h * 0.8) });
}
/** Bent poles with a projecting hood over the opening. The fibre bindings follow the pitch of each house. */
function shelter(w: Works, t: Site) {
  const R = Math.min(t.W, t.D) / 2 - 0.22, bark = /algon|bark/.test(t.family), mat = /khoi|fulani/.test(t.family);
  const H = R * ((bark ? 1.01 : 0.91) + 0.105 * w.r(51)), finish = bark ? "planks" : mat ? "reed" : "thatch";
  const tones = bark ? ["#b59a78", "#a08463", "#c4aa86"] : mat ? ["#c9ab6e", "#b8985a", "#d6bb82"] :
    w.pick([["#d7b574", "#b58f51", "#f0d089"], ["#c8ad6b", "#a58546", "#e3c785"], ["#c9ae71", "#ae9054", "#ccbb84"]], 2);
  const courses = mat || bark ? 0 : w.r(54) < 0.5 ? 3 : 4;
  dome(w, 0, 0, 0, R, H, { finish, tones, line: round, rows: 16, courses });
  const lash = "#77462b", reed = "#c19058";
  for (const q of courses ? [(1.42 / courses), (courses - 0.59) / courses] : [0.28, 0.62]) {
    const r = R * round(q) + (courses ? 0.075 : 0.03);
    w.add(part(ring(0.029 / r, 36), lash, [0, H * q, 0], [Math.PI / 2, 0, 0], r, 0.1, reed));
  }
  if (courses) {
    w.add(part(ball(12, 6), tones[1], [0, H, 0], [0, 0, 0], [0.225, 0.12, 0.225], 0.12, tones[2]));
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      w.rod(v(0, H, 0), v(Math.cos(a) * 0.13, H + 0.16 + 0.07 * w.r(i), Math.sin(a) * 0.13), 0.055, tones[0], { sides: 5, end: 0.027 });
    }
    w.add(part(ring(0.18, 12), lash, [0, H + 0.105, 0], [Math.PI / 2, 0, 0], 0.126, 0.16));
  }
  const angle = Math.atan2(t.door, t.D / 2), front = R + 0.14, rise = Math.min(0.59, H * 0.31), width = Math.min(0.5, R * 0.38);
  const point = (x: number, y: number, z: number) => v(x * Math.cos(angle) + z * Math.sin(angle), y, z * Math.cos(angle) - x * Math.sin(angle));
  const s = w.sheet(finish), arch = (i: number, d: number) => {
    const a = Math.PI * Math.min(1, Math.max(0, (i - 1) / 10)), x = width * Math.cos(a), y = i === 0 || i === 12 ? 0 : rise + width * Math.sin(a);
    return point(x, y, front - d);
  };
  // The arched reed tunnel runs back into the thatch. Its inside falls away in warm shade.
  s.net(12, 3, (i, j) => ({
    p: arch(i, [0, 0.075, 0.32, R * 0.69][j]), uv: [0.21 * i, j * 0.27],
    c: dim(tones[i % 3], [0.8, 1.1, 0.95, 0.42][j]),
  }), true);
  s.net(10, 4, (i, j) => {
    const p = arch(i + 1, 0.052);
    p.y *= j / 4;
    return { p, uv: [i / 10, j / 4], c: C("#221722").lerp(C("#a46239"), (1 - j / 4) ** 3 * 0.88) };
  }, true);
  for (let i = 0; i < 12; i++) w.rod(arch(i, 0), arch(i + 1, 0), 0.046, i % 2 ? reed : "#ac743d", { sides: 7 });
  for (const x of [-width, width]) for (const y of [0.075, rise, rise + 0.055]) {
    const p = point(x, y, front);
    w.add(part(ring(0.25, 9), y === rise ? lash : "#e3bf88", p.toArray(), [Math.PI / 2, 0, 0], 0.057, 0.09));
  }
}
type Hut = (w: Works, t: Site) => void;
/** Dwellings that are round, tented or otherwise all roof. First match wins. */
export const HUTS: [RegExp, Hut][] = [
  [/hut-house-daga|house-rondavel/, (w, t) => rondavel(w, t, { wall: "mud", tone: "#d39a68", bands: [[0.42, 0.74, "#5c2f22"], [0.74, 1.02, "#f2e2c2"], [1.02, 1.24, "#b5522f"]], plinth: "#b98458" })],
  [/hut-house-tukul|house-round-stone/, (w, t) => rondavel(w, t, { wall: /stone/.test(t.family) ? "rubble" : "reed", tone: /stone/.test(t.family) ? "#a79c8a" : "#c4a066", pitch: 1.12, over: 0.62, posts: !/stone/.test(t.family), top: "#b5502c", courses: 6 })],
  [/house-round/, (w, t) => rondavel(w, t, { wall: "mud", tone: w.pick(["#e4cfa2", "#d9b681", "#cfa56f"], 2), bands: w.r(3) > 0.5 ? [[0.3, 0.6, "#b5653f"]] : [], pitch: 1.14, over: 0.56 })],
  [/hut-house-nguni/, (w, t) => { const R = Math.min(t.W, t.D) / 2 - 0.3; dome(w, 0, 0, 0, R, R * 1.05, { finish: "thatch", tones: STRAWS, line: round, rows: 14 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI; let last: THREE.Vector3 | undefined; for (let j = 0; j <= 14; j++) { const q = (j / 14) * Math.PI, p = v(Math.cos(a) * Math.cos(q) * (R + 0.03), Math.sin(q) * R * 1.05 + 0.03, Math.sin(a) * Math.cos(q) * (R + 0.03)); if (last) w.rod(last, p, 0.018, "#7a5a34", { sides: 4 }); last = p; } } for (const q of [0.25, 0.5, 0.75]) w.add(part(ring(0.012, 36), "#7a5a34", [0, R * 1.05 * q, 0], [Math.PI / 2, 0, 0], R * round(q) + 0.03, 0.1)); w.rod(v(0, R, 0), v(0, R + 0.45, 0), 0.06, STRAW[2], { end: 0.03 }); door3(w, brow(R * 0.98), 0.6, 0, "curtain", { frame: WOOD }, { W: 0.8, H: 1.05, cloth: "#a97f4a" }); }],
  [/hut-house-mississippian/, (w, t) => { const W = t.W - 1, D = t.D - 0.8, b = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 }; for (const f of [new Face(v(b.x0, 0, b.z1), v(b.x1, 0, b.z1), 0, 1.9), new Face(v(b.x1, 0, b.z1), v(b.x1, 0, b.z0), 0, 1.9), new Face(v(b.x0, 0, b.z0), v(b.x0, 0, b.z1), 0, 1.9), new Face(v(b.x1, 0, b.z0), v(b.x0, 0, b.z0), 0, 1.9)]) walling(w, f, "mud", "#d2a672"); door3(w, new Face(v(b.x0, 0, b.z1), v(b.x1, 0, b.z1), 0, 2), W / 2, 0.02, "curtain", { frame: WOOD }, { W: 0.86, H: 1.5, cloth: "#b5522f" }); roof(w, { ...b, y: 1.9 }, { cover: "thatch", tones: REED, pitch: 1.3, over: 0.46, form: "hip", thick: 0.36 }); }],
  [/steppe-cart/, (w, t) => { const R = Math.min(t.W * 0.34, t.D / 2 - 0.1); w.box(R * 2.3, 0.16, R * 1.9, 0, 0.72, 0, "#8a5f3e", { top: "#a87850" }); for (const x of [-R * 0.62, R * 0.62]) for (const z of [-1, 1]) { w.add(part(ring(0.1, 22), "#6b4630", [x, 0.52, z * R * 0.98], [0, 0, 0], 0.5, 0.2)); for (let i = 0; i < 4; i++) w.beam(v(x + Math.cos(i * 0.785) * 0.48, 0.52 + Math.sin(i * 0.785) * 0.48, z * R * 0.98), v(x - Math.cos(i * 0.785) * 0.48, 0.52 - Math.sin(i * 0.785) * 0.48, z * R * 0.98), 0.05, 0.05, "#7a5236"); w.add(part(ball(9, 7), "#5a3a28", [x, 0.52, z * R * 1.02], [0, 0, 0], 0.1, 0.3)); } for (const z of [-0.3, 0.3]) w.rod(v(-R * 1.1, 0.7, z), v(-R * 2, 0.36, z), 0.05, "#8a5f3e"); ger(w, { ...t, W: R * 2.1, D: R * 2.1 }, { felt: "#f2ecdf", trim: "#3f6f9a", door: "#a63c28", y: 0.8 }); }],
  [/steppe-(tent|winter)|camp-felt/, (w, t) => ger(w, t, /winter/.test(t.family) ? { felt: "#d3c6ae", trim: "#8a5a3a", door: "#7a4a2f", band: "#a9713f" } : w.pick([{ felt: "#f6f1e6", trim: "#3f6f9a", door: "#a63c28", band: "#d9853a" }, { felt: "#f1e9d8", trim: "#b8402f", door: "#2f6a5a", band: "#d9a03a" }, { felt: "#e9ddc6", trim: "#a9713f", door: "#8a3a2a", band: "#c9783a" }], 5))],
  [/pastoral-tent-(sami|nenets|evenki|plains)|camp-cone|house-tent/, (w, t) => cone3(w, t, /plains/.test(t.family) ? { finish: "cloth", tones: ["#f3e6ca", "#ecdcba"], bands: ["#b5402c", "#2f5f8a", "#d9a03a"], poles: 13, h: 3.6 } : /evenki/.test(t.family) ? { finish: "planks", tones: ["#d9cbb0", "#c4b394"], h: 3 } : /sami/.test(t.family) ? { finish: "cloth", tones: ["#cdbb9a", "#bca985"], h: 2.8 } : { finish: "cloth", tones: ["#b79a74", "#a68964", "#c4a983"], h: 3.1 })],
  [/pastoral-tent-tuareg|camp-(leather|goat|canvas)/, (w, t) => awninged(w, t, /canvas/.test(t.family) ? ["#efe6d2", "#e4d8be"] : /goat/.test(t.family) ? ["#3a3230", "#4a403c"] : ["#a9643a", "#b8744a", "#9a5630"], 1.75)],
  [/black-tent/, (w, t) => awninged(w, t, /tibet/.test(t.family) ? ["#2f2a2c", "#3a3436"] : ["#3a302c", "#46382f", "#efe2c4", "#3a302c"], 1.95)],
  [/pastoral-tent-fulani|camp-(dome|brush)|house-dome|forager-shelter-(san|khoi|great|algon|aboriginal|forager)/, shelter],
  [/inuit-snow/, (w, t) => { const R = Math.min(t.W, t.D) / 2 - 0.25; for (let j = 0; j < 7; j++) { const q0 = j / 7, r = R * round(q0 + 0.05), n = Math.max(5, Math.round((r * 6.28) / 0.46)); for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * Math.PI * 2; w.box((r * 6.28) / n * 0.97, R / 6.2, 0.2, Math.sin(a) * r, R * (q0 + 0.07), Math.cos(a) * r, "#a9c4dc", { top: "#eef6fd", rot: [-(q0 * 1.1), a, 0], round: 0.3 }); } } w.add(part(ball(16, 10), "#c4d8ea", [0, 0, 0], [0, 0, 0], [R * 0.96, R * 0.98, R * 0.96], 0.2, "#f1f8ff")); for (let i = 0; i < 3; i++) w.add(part(ring(0.2, 18), i % 2 ? "#d3e3f1" : "#c4d8ea", [0, 0.26, R * 0.92 + i * 0.22], [0, 0, 0], [0.5, 0.56, 0.6], 0.25, "#f1f8ff")); w.add(part(ball(12, 8), "#22303f", [0, 0.2, R + 0.44], [0, 0, 0], [0.38, 0.42, 0.06])); }],
  [/inuit-sod|house-pit|enkang/, (w, t) => { const R = t.W / 2 - 0.3, k = (t.D / 2 - 0.25) / R, dung = /enkang/.test(t.family); dome(w, 0, 0, 0, R, dung ? 1.55 : 1.5, { finish: "mud", tones: dung ? ["#a98058", "#9a7250", "#b98f66"] : TURF, line: (q) => (1 - q ** 3.2) ** 0.5, flat: k, rows: 10 }); door3(w, brow(R * k * 0.98), 0.6, 0, dung ? "open" : "hide", { frame: WOOD }, { W: 0.76, H: 1.15, cloth: "#7a5a40" }); if (!dung) for (const x of [-0.72, 0.72]) w.add(part(ball(9, 7), "#8d877a", [x, 0.2, R * k * 0.95], [0, 0, 0], [0.26, 0.3, 0.22], 0.12, "#b0a99a")); else for (let i = 0; i < 9; i++) w.rod(v(Math.cos(i * 0.7) * R, 0, Math.sin(i * 0.7) * R * k), v(Math.cos(i * 0.7) * R * 0.98, 0.9, Math.sin(i * 0.7) * R * k * 0.98), 0.03, WOOD, { sides: 5 }); }],
  [/iroquoian/, (w, t) => barrel(w, t, { finish: "planks", tones: ["#a98a66", "#98795a", "#b99a76"], h: 2.5, hoops: "#7a5a3c", vents: true })],
  [/amazon-maloca/, (w, t) => { const R = t.W / 2 - 0.5, k = (t.D / 2 - 0.3) / R; drum(w, R * 0.94, 1.5, "reed", "#c9a868", k); door3(w, brow(R * k * 0.94), 0.6, 0.02, "open", { frame: WOOD }, { W: 1, H: 1.4 }); dome(w, 0, 1.2, 0, R + 0.3, R * 1.02, { finish: "thatch", tones: [PALM[1], PALM[0], PALM[2]], line: (q) => (1 - q) ** 0.8 + 0.04, flat: k, rows: 20, courses: 7, lip: 0.3 }); crossed(w, 0.12, 1.2 + R, 0.4, 6, WOOD, 0.3); }],
  [/pacific-house-samoan/, (w, t) => { const R = t.W / 2 - 0.5, k = (t.D / 2 - 0.35) / R; w.add(part(tube(1, 1.04, 34), "#6f6a68", [0, 0.16, 0], [0, 0, 0], [R + 0.28, 0.36, (R + 0.28) * k], 0.12, "#a39c94")); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; w.rod(v(Math.cos(a) * R, 0.3, Math.sin(a) * R * k), v(Math.cos(a) * R, 2.1, Math.sin(a) * R * k), 0.075, "#8a6240", { sides: 8, top: "#a97c54" }); } for (const [x, c] of [[-R * 0.4, "#c9a864"], [R * 0.2, "#b8402f"]] as const) w.box(R * 0.5, 0.04, R * k * 0.8, x, 0.36, 0, c); dome(w, 0, 1.95, 0, R + 0.42, 1.95, { finish: "thatch", tones: [PALM[1], PALM[0], PALM[2]], line: (q) => (1 - q ** 1.7) ** 0.72, flat: k, rows: 18, courses: 6, lip: 0.24 }); w.rod(v(-R * 0.36, 3.88, 0), v(R * 0.36, 3.88, 0), 0.12, PALM[2], { sides: 8 }); }],
  [/ainu-chise/, (w, t) => { const W = t.W - 0.8, D = t.D - 0.5, b = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 }; for (const f of [new Face(v(b.x0, 0, b.z1), v(b.x1, 0, b.z1), 0, 1.7), new Face(v(b.x1, 0, b.z1), v(b.x1, 0, b.z0), 0, 1.7), new Face(v(b.x0, 0, b.z0), v(b.x0, 0, b.z1), 0, 1.7), new Face(v(b.x1, 0, b.z0), v(b.x0, 0, b.z0), 0, 1.7)]) walling(w, f, "thatch", "#c4a468"); door3(w, new Face(v(b.x0, 0, b.z1), v(b.x1, 0, b.z1), 0, 2), W / 2, 0.02, "curtain", { frame: WOOD }, { W: 0.8, H: 1.35, cloth: "#2f3f5a" }); roof(w, { ...b, y: 1.7 }, { cover: "thatch", tones: REED, pitch: 1.4, over: 0.34, form: "hip", thick: 0.4 }); }],
  [/northwest-house/, (w, t) => { const W = t.W - 0.5, D = t.D - 0.5, z = D / 2, h = 2.1, b = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: z }, k = 0.36, head = (u: number) => h + k * (W / 2) * (1 - Math.abs(u / (W / 2) - 1)), f = new Face(v(b.x0, 0, z), v(b.x1, 0, z), 0, h); walling(w, f, "planks", "#a07a56", { head }); walling(w, new Face(v(b.x1, 0, b.z0), v(b.x0, 0, b.z0), 0, h), "planks", "#a07a56", { head }); walling(w, new Face(v(b.x1, 0, z), v(b.x1, 0, b.z0), 0, h), "planks", "#94704e"); walling(w, new Face(v(b.x0, 0, b.z0), v(b.x0, 0, z), 0, h), "planks", "#94704e"); roof(w, { ...b, y: h }, { cover: "shingle", tones: ["#8a8078", "#9c9288", "#776e66"], pitch: k, over: 0.3, form: "front", verge: 0.34, wood: "#7a5a40" });
    // The crest on the front: ovoid eyes and a beak in black, red and blue-green, and a carved pole.
    const put = (g: THREE.BufferGeometry, u: number, y: number) => w.add(f.pin(g, u, y, 0.02)); for (const s of [-1, 1]) { put(part(ball(16, 8), "#221f22", [0, 0, 0], [0, 0, s * 0.12], [0.72, 0.4, 0.04]), W / 2 + s * W * 0.27, 1.3); put(part(ball(14, 8), "#f1e6cf", [0, 0, 0.03], [0, 0, 0], [0.5, 0.26, 0.04]), W / 2 + s * W * 0.27, 1.3); put(part(ball(12, 8), "#221f22", [0, 0, 0.06], [0, 0, 0], [0.24, 0.2, 0.04]), W / 2 + s * W * 0.27, 1.3); put(part(block(1.2, 0.2, 0.05, 0.4), "#b8332a", [0, 0, 0.02], [0, 0, s * 0.16]), W / 2 + s * W * 0.27, 1.86); put(part(block(0.9, 0.18, 0.05, 0.4), "#2f8a86", [0, 0, 0.02], [0, 0, -s * 0.1]), W / 2 + s * W * 0.29, 0.62); }
    for (let i = 0; i < 5; i++) { const y = 0.42 + i * 0.8, c = ["#b8332a", "#2f8a86", "#221f22", "#c9a26a", "#b8332a"][i]; w.add(part(tube(0.92, 1, 14), dim(c, 0.86), [0, y, z + 0.2], [0, 0, 0], [0.34, 0.8, 0.34], 0.2, c)); for (const s of [-1, 1]) { w.add(part(ball(9, 7), "#f1e6cf", [s * 0.14, y + 0.14, z + 0.5], [0, 0, 0], [0.09, 0.08, 0.05], 0.2), part(ball(7, 5), "#1c1a1c", [s * 0.14, y + 0.14, z + 0.55], [0, 0, 0], 0.035)); } w.add(part(cone(4), i % 2 ? "#d9a03a" : "#221f22", [0, y - 0.08, z + 0.6], [1.7, 0, 0], [0.13, 0.3, 0.1], 0.2)); } for (const s of [-1, 1]) w.box(1.1, 0.16, 0.08, s * 0.66, 4.15, z + 0.2, "#221f22", { rot: [0, 0, s * 0.24], top: "#2f8a86" }); w.add(f.pin(part(ball(12, 9), "#1c1a22", [0, 0.5, 0], [0, 0, 0], [0.34, 0.5, 0.06]), W / 2 + 0.0, 0, 0.42)); }],
  [/pacific-house-maori|religious-wharenui|hall-carved-gable/, (w, t) => { const W = Math.min(t.W - 0.6, 6), D = t.D - 0.5, z = D / 2, h = 1.6, porch = 0.95, k = 0.86, b = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: z - porch }, head = (u: number) => h + k * (W / 2) * (1 - Math.abs(u / (W / 2) - 1)), f = new Face(v(b.x0, 0, b.z1), v(b.x1, 0, b.z1), 0, h), red = "#9a3a2a"; walling(w, f, "planks", red, { head }); walling(w, new Face(v(b.x1, 0, z), v(b.x1, 0, b.z0), 0, h), "reed", "#b89458"); walling(w, new Face(v(b.x0, 0, b.z0), v(b.x0, 0, z), 0, h), "reed", "#b89458"); walling(w, new Face(v(b.x1, 0, b.z0), v(b.x0, 0, b.z0), 0, h), "planks", red, { head }); roof(w, { ...b, z1: z, y: h }, { cover: "thatch", tones: REED, pitch: k, over: 0.32, form: "front", verge: 0.1, thick: 0.26 });
    for (const s of [-1, 1]) { const a = v(s * (W / 2 + 0.42), h - 0.42, z + 0.16), e = v(0, h + k * (W / 2) + 0.42, z + 0.16); w.beam(a, e, 0.14, 0.34, red, v(0, 0, 1)); for (let i = 1; i < 9; i++) { const p = a.clone().lerp(e, i / 9); w.add(part(ring(0.3, 12), i % 2 ? "#f1e6cf" : "#221f22", [p.x, p.y, p.z + 0.08], [0, 0, 0], 0.09, 0.2)); } w.box(0.32, h + 0.5, 0.3, s * (W / 2 + 0.1), (h + 0.5) / 2 - 0.1, z + 0.12, dim(red, 0.9), { top: red }); w.add(part(ball(10, 8), red, [s * (W / 2 + 0.1), h * 0.8, z + 0.3], [0, 0, 0], [0.15, 0.2, 0.1], 0.2)); } w.add(part(ball(12, 9), red, [0, h + k * (W / 2) + 0.5, z + 0.24], [0, 0, 0], [0.26, 0.34, 0.2], 0.2)); for (const s of [-1, 1]) w.add(part(ball(7, 5), "#7fe0d0", [s * 0.09, h + k * (W / 2) + 0.56, z + 0.42], [0, 0, 0], 0.045, 0.9)); door3(w, f, W / 2 - 0.5, 0.05, "plank", { frame: "#221f22", leaf: "#7a2f22" }, { W: 0.8, H: 1.35 }); w.glass(f.pin(part(block(0.7, 0.6, 0.04, 0.1), "#27303a", [0, 0, 0.02]), W / 2 + 0.75, 1), true); }],
];
export type { Hut };
