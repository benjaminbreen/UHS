import * as THREE from "three";
import { ball, cone, part, ring, tube } from "./clay";
import type { Site } from "./assemble";
import { block, C, dim, Face, v, walling, type Finish, type Works } from "./kit";
import { door3 } from "./openings";
import { dome, roof } from "./roofs";
import { PALM, REED, STRAW, TURF } from "./traditions";

const STRAWS = [STRAW[1], STRAW[0], STRAW[2]], round = (t: number) => Math.sqrt(Math.max(0, 1 - t * t)), WOOD = "#7a5638";
/** A ring wall, smooth or built of something. */
function drum(w: Works, R: number, h: number, finish: Finish, tone: string, flat = 1, bands: [number, number, string][] = [], gap = 0) {
  const s = w.sheet(finish), n = 40, rows = [0, 0.35, ...bands.flatMap(([a, b]) => [a - 0.001, a, b, b + 0.001]), h - 0.3, h].filter((y) => y >= 0 && y <= h).sort((a, b) => a - b);
  s.net(n, rows.length - 1, (i, j) => {
    const a = gap ? gap + i / n * (Math.PI * 2 - 2 * gap) : Math.PI / 2 + i / n * Math.PI * 2, y = rows[j], b = bands.find(([p, q]) => y >= p && y <= q);
    const k = (y < 0.01 ? 0.62 : 1) * (y > h - 0.01 ? 0.68 : 1);
    return { p: v(Math.sin(a) * R, y, Math.cos(a) * R * flat), uv: [a * R, y], c: dim(b ? b[2] : tone, k) };
  });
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
function winterHouse(w: Works, t: Site) {
  const x = t.W / 2 - 0.36, z = t.D / 2 - 0.32, h = 1.46 + w.r(45) * 0.18;
  const bark = /manchurian/.test(t.family) && w.r(46) > 0.5, pitch = bark ? 0.57 : 0.38;
  const log = w.pick(["#965e35", "#85674a", "#a77549"], 41);
  for (const d of [-1, 1]) {
    const front = new Face(v(-d * x, 0, d * z), v(d * x, 0, d * z), 0, h);
    walling(w, front, "logs", log);
    walling(w, new Face(v(d * x, 0, d * z), v(d * x, 0, -d * z), 0, h), "logs", log, { head: u => h + pitch * (z - Math.abs(u - z)) });
    if (d > 0) door3(w, front, x + t.door, 0.03, "hide", { frame: "#593824" }, { W: 0.75, H: 1.16, cloth: "#bd8352" });
    for (const e of [-1, 1]) for (let i = 0; i < 5; i++) {
      const a = v(x * d, 0.14 + 0.27 * i, z * e);
      w.rod(a, a.clone().add(i % 2 ? v(0.15 * d, 0, 0) : v(0, 0, 0.15 * e)), 0.116, "#734524", { sides: 7, top: "#be9462" });
    }
    w.add(part(ball(10, 5), "#674530", [x * d, 0, 0], [0, 0, 0], [0.34, 0.66, z + 0.1], 0.06, "#a58254"));
  }
  roof(w, { x0: -x, x1: x, z0: -z, z1: z, y: h }, { pitch, over: 0.22, cover: bark ? "shingle" : "turf", tones: bark ? ["#ae774a", "#936248"] : TURF, thick: 0.23, rafters: true });
}
/** A felt tent on a lattice: low wall, shallow crown, ropes and a painted door. */
function ger(w: Works, t: Site, o: { felt: string; trim: string; door: string; band?: string; y?: number }) {
  const R = Math.min(t.W, t.D) / 2 - 0.22, y = o.y ?? 0;
  const early = /scytho-saka/.test(t.family) || /xiongnu/.test(t.family) && w.r(33) < 0.5;
  const h = Math.min(1.5, R * 0.95) * (early ? 0.7 : 1), rise = R * (early ? 0.92 : 0.6 + w.r(34) * 0.1);
  const cloth = w.sheet("cloth"), start = cloth.pos.length, plain = early || (t.wealth === 0 && w.r(35) > 0.35);
  const felt = plain ? w.pick(["#ad8863", "#b9a287", "#d4c1a1"], 7) : o.felt;
  const half = Math.min(0.397, R * 0.33), gap = Math.asin(half / R), z = Math.cos(gap) * R, beam = half * 0.22;
  drum(w, R, h, "cloth", felt, 1, [[0.025, h * 0.13, dim(felt, 0.52).getStyle()], [h * 0.72, h * 0.94, o.trim]], gap);
  if (y) for (let i = start + 1; i < cloth.pos.length; i += 3) cloth.pos[i] += y;
  const line = (q: number) => early ? 0.14 + round(q) * 0.86 : 1 - q ** 1.2 * 0.86;
  const eave = y + h - 0.04, top = eave + rise, red = plain ? WOOD : o.door;
  dome(w, 0, eave, 0, R + 0.06, rise, { finish: "cloth", tones: [felt, dim(felt, 0.86).getStyle()], line, rows: 10 });
  w.add(part(ring(0.15, 18), red, [0, top, 0], [Math.PI / 2, 0, 0], R * 0.17, 0.3), part(tube(1, 1, 18), "#2a2024", [0, top - 0.02, 0], [0, 0, 0], [R * 0.15, 0.04, R * 0.15]));
  w.vent(0, top + 0.06, 0);
  for (let i = 0; i < 4; i++) w.beam(v(Math.cos(i * 0.785) * R * 0.17, top + 0.03, Math.sin(i * 0.785) * R * 0.17), v(-Math.cos(i * 0.785) * R * 0.17, top + 0.03, -Math.sin(i * 0.785) * R * 0.17), 0.03, 0.03, red, v(0, 1, 0));
  for (const q of [0.3, 0.62]) cloth.net(40, 2, (i, j) => {
    const a = gap + i / 40 * (Math.PI * 2 - 2 * gap), r = R + (j === 1 ? 0.023 : 0.006);
    return { p: v(Math.sin(a) * r, y + h * q + (j - 1) * beam * 0.24, Math.cos(a) * r), uv: [i, j], c: C(j === 1 ? "#a16b42" : "#59311f") };
  });
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4;
    cloth.net(2, 10, (j, k) => {
      const q = k / 10, r = (R + 0.06) * line(q) + 0.024, dx = (j - 1) * 0.025;
      return { p: v(Math.sin(a) * r + Math.cos(a) * dx, eave + q * rise + 0.01, Math.cos(a) * r - Math.sin(a) * dx), uv: [dx, q], c: dim(plain ? "#875635" : o.trim, j === 1 ? 1.4 : 0.73) };
    });
  }
  if (!plain) for (let i = 0; i < 18; i++) {
    const a = i * Math.PI / 9, p = (x: number, q: number) => v(Math.sin(a + x) * (R + 0.011), y + h * q, Math.cos(a + x) * (R + 0.011));
    if (Math.min(a, Math.PI * 2 - a) < gap + 0.09) continue;
    cloth.quad([p(-0.09, 0.83), p(0, 0.75), p(0.09, 0.83), p(0, 0.91)], C("#f6cf7c"), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  // The felt and its tension bands end at the jambs. The sill sits on the ground or wagon bed.
  const W = half * 2, H = h - beam, gold = o.band ?? "#dfa048", dark = "#42231d";
  w.box(W, H, 0.055, 0, y + H / 2, z - 0.04, "#281925");
  w.box(W + beam, beam, 0.18, 0, y + beam / 2, z, dark, { top: WOOD });
  w.box(W + beam * 1.5, beam * 1.35, 0.14, 0, y + H, z, WOOD, { top: red });
  for (const e of [-1, 1]) {
    const x = e * half;
    w.box(beam, H, 0.13, x, y + H / 2, z, dim(red, 0.58), { top: red });
    if (!plain) w.box(beam * 0.42, H * 0.86, 0.018, x, y + H * 0.5, z + 0.065, gold);
  }
  if (plain || /early-turkic/.test(t.family)) {
    const hue = plain ? "#b0794e" : o.trim, tie = plain ? "#643e29" : "#f8d08a";
    const lifted = w.r(87) < 0.5 ? 0.23 : 0.37;
    const hem = [0, 0.076, 0.084, 0.14, 0.148, 0.35, 0.55, 0.77, 0.81, 0.816, 0.85, 0.858, 1];
    cloth.net(16, hem.length - 1, (i, j) => {
      const u = i / 8 - 1, q = hem[j], fall = 1 - q, wave = Math.cos(u * Math.PI * 4);
      const drop = H * (lifted + 0.09 * (1 - u * u) + 0.024 * wave);
      const p = v(u * half * 0.98, y + H - (H - drop) * fall, z + 0.04 + fall * (0.035 + wave * 0.018));
      const c = dim((q >= 0.084 && q <= 0.14) || (q >= 0.816 && q <= 0.85) || i === 1 || i === 15 ? tie : hue, (0.87 + wave * 0.16) * (q === 1 ? 0.56 : 1));
      return { p, uv: [u * half, q * H], c };
    });
    const pin = (x: number) => v(x * half, y + H, z + 0.093);
    w.rod(pin(-1.1), pin(1.1), beam * 0.68, felt, { sides: 8 });
    for (const e of [-1, 1]) w.rod(pin(e * 0.68), pin(e * 0.81), beam * 0.75, dark, { sides: 8 });
  } else for (const e of [-1, 1]) {
    w.box(half * 0.89, H - beam, 0.05, e * half * 0.45, y + H / 2, z + 0.015, red);
    for (const q of [0.31, 0.69]) {
      w.box(half * 0.69, H * 0.29, 0.026, e * half * 0.45, y + H * q, z + 0.046, gold);
      w.box(half * 0.52, H * 0.21, 0.017, e * half * 0.45, y + H * q, z + 0.06, dim(red, 0.74));
    }
  }
}
// A perishable frame is an inference for Archaic northwestern Mexico.
const aridCamp = (t: Site) => (t.year ?? 0) < -2000 && t.lat !== undefined && t.lon !== undefined && t.lat >= 20 && t.lat <= 35 && t.lon >= -116 && t.lon <= -98;
/** Hides or bark laid over a cone of poles whose ends stand out at the top. */
function cone3(w: Works, t: Site, o: { finish: Finish; tones: string[]; bands?: string[]; h?: number; poles?: number }) {
  const R = Math.min(t.W, t.D) / 2 - 0.2, low = /house-tent/.test(t.family) && aridCamp(t);
  const H = (low ? R * 1.25 : o.h ?? Math.min(3.75, R * 1.94)) * (0.91 + w.r(92) * 0.18), s = w.sheet(o.finish);
  const ribs = low ? 9 : 14, lean = (w.r(87) - 0.5) * R * 0.19;
  const rows = 12, n = ribs * 4, door = Math.min(0.61, R * 0.43), head = Math.min(H * 0.6, 1.42), gap = Math.asin(door / R);
  const angle = Math.atan2(t.door, t.D / 2), warm = w.r(96) * 0.2, tones = o.tones.map(c => dim(c, 0.91 + warm));
  const hem = (q: number) => gap * Math.max(0, 1 - (q * H / head) ** 2.5);
  const point = (u: number, q: number, edge = 0) => {
    const a = angle + hem(q) + u * (Math.PI * 2 - 2 * hem(q)), crease = Math.cos(u * Math.PI * 2 * ribs);
    const r = R * (1 - q * 0.93) * (1 + crease * 0.024) + (low ? 0.14 : -0.05) * Math.sin(q * Math.PI) + edge;
    return v(Math.sin(a) * r + lean * q, H * q, Math.cos(a) * r);
  };
  const at = (j: number) => j <= 5 ? j * head / (5 * H) : head / H + (j - 5) / (rows - 5) * (1 - head / H);
  s.net(n, rows, (i, j) => {
    const q = at(j), band = o.bands && (j === 0 ? o.bands[0] : j > rows - 2 ? o.bands[1] : undefined);
    const p = point(i / n, q), fold = i % 4 === 0 ? 0.83 : 1, foot = j === 0 ? 0.54 : j === 1 ? 0.87 : 1;
    return { p, uv: [(i / n) * R * 4.2, q * H], c: (band ? C(band) : tones[((i % n) >> 2) % tones.length].clone()).multiplyScalar(fold * foot * (1 + 0.08 * q)) };
  });
  // Hides meet in short, uneven laps. A narrow turn throws shade under each seam.
  if (o.finish === "cloth") for (const base of low ? [0.43] : [0.25, 0.59]) {
    const offset = (i: number) => base + 0.036 * Math.sin(i * 4 * Math.PI / n) + 0.026 * w.r(i % n, 83);
    s.net(n, 2, (i, j) => {
      const q = offset(i) + [0, 0.015, 0.042][j];
      return { p: point(i / n, q, [0.01, 0.033, 0.01][j]), uv: [i * 0.19, q * H], c: dim(tones[((i % n) >> 2) % tones.length], [0.45, 1.23, 0.99][j]) };
    });
  }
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
    if (w.r(i, 94) < 0.32) continue;
    const p = point((i + w.r(i, 98) * 0.4) / 11, 0, 0.082), k = 0.088 + w.r(i, 99) * 0.088;
    w.add(part(ball(7, 5), "#827368", [p.x, k * 0.34, p.z], [0.14, i * 2.4, 0.12], [k, k * 0.68, k * 1.36], 0.13, "#ad9782"));
  }
  const count = low ? 5 : o.poles ?? 8;
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count, p = point(i / count, 0.95), length = R * (low ? 0.09 : 0.17);
    w.rod(p, v(lean - Math.sin(angle + a) * length, H + length * (0.93 + w.r(i, 23) * 0.84), -Math.cos(angle + a) * length), 0.035, WOOD, { sides: 5, end: 0.023 });
  }
  w.vent(lean, H + 0.04, 0);
  w.add(part(ring(0.22, 12), "#6f432c", [lean, H, 0], [Math.PI / 2, 0, 0], R * 0.079, 0.18));
  if (o.bands) for (let i = 0; i < 7; i++) {
    const u = (i + 0.5) / 7, p = point(u, 0.36, 0.018);
    w.add(part(ball(9, 6), o.bands[i % o.bands.length], p.toArray(), [-Math.atan2(R, H), angle + u * Math.PI * 2, 0], [0.16, 0.16, 0.035], 0.1));
  }
}
function guy(w: Works, at: THREE.Vector3, x: number, z: number) {
  const peg = v(x, 0.12, z);
  w.rod(at, peg, 0.014, "#d9c8a0", { sides: 4 });
  w.rod(v(x, -0.04, z), peg.clone().add(v(0.025, 0.06, 0)), 0.024, WOOD, { sides: 5 });
}
/** Two uprights carry a single ridge. The entrance flaps draw back to either side. */
function wedge(w: Works, t: Site) {
  const canvas = /canvas/.test(t.family), s = w.sheet("cloth");
  const X = t.W / 2 - 0.47, Z = t.D / 2 - 0.26, H = (canvas ? 2.14 : 1.87) + 0.17 * w.r(12);
  const cloth = canvas ? w.pick(["#e8d9b4", "#ddd2b7", "#f1e8d4"], 15) : w.pick(["#a95532", "#a96f3d", "#925332"], 15);
  const open = 0.21 + w.r(13) * 0.34, spans = 4;
  const flank = (e: number, u: number, q: number) => {
    const billow = Math.sin(q * Math.PI) * (0.12 + 0.037 * Math.sin(u * spans * Math.PI * 2));
    return v(e * (X * (1 - q) - billow), H * q + 0.04 * (1 - q), (u * 2 - 1) * Z);
  };
  w.rod(v(0, H, -Z - 0.14), v(0, H, Z + 0.14), 0.054, WOOD, { sides: 8 });
  for (const e of [-1, 1]) {
    w.rod(v(0, 0, e * (Z - 0.14)), v(0, H + 0.07, e * (Z - 0.14)), 0.045, WOOD, { sides: 7 });
    s.net(spans * 4, 8, (i, j) => ({
      p: flank(e, i / (spans * 4), j / 8), uv: [i * Z / 8, j * H / 8],
      c: dim(cloth, (i % 4 ? 1 : 0.79) * (j ? 0.96 + w.r(Math.floor(i / 4), e) * 0.09 : 0.46)),
    }), e > 0);
    for (let i = 0; i <= spans; i++) {
      const a = flank(e, i / spans, 0.08);
      guy(w, a, e * (X + 0.26), a.z);
    }
    for (const end of [-1, 1]) s.net(6, 8, (i, j) => {
      const q = j / 8, p = flank(e, end > 0 ? 1 : 0, q), slit = end > 0 ? open * Math.max(0, 1 - q ** 3) : 0;
      p.x *= slit + (1 - slit) * i / 6;
      p.z += end * Math.sin(i * 2) * 0.063 * (1 - q);
      return { p, uv: [p.x, p.y], c: dim(cloth, (i ? 0.92 : 0.69) * (j ? 1 : 0.56)) };
    }, end !== e);
    w.rod(flank(e, 1, 0), flank(e, 1, 1), 0.025, dim(cloth, 0.75), { sides: 6 });
  }
  s.quad([v(-X * 0.86, 0, Z - 0.06), v(X * 0.86, 0, Z - 0.06), v(0, H, Z - 0.06)], C("#452a21"), [[0, 0], [1, 0], [0.5, 1]], [1.16, 1.16, 0.22]);
}
/** Cloth strips under tension between pegs and a row of poles. */
function awninged(w: Works, t: Site) {
  const W = t.W - 0.84, D = t.D - 0.86, s = w.sheet("cloth"), poles = Math.max(2, Math.round(W / 2));
  const dark = /tibet/.test(t.family) ? "#2f2a2c" : "#3a302c", contrast = /bedouin/.test(t.family) ? "#e4c8a1" : "#5a4440";
  const nu = poles * 8, tall = 1.83 + w.r(73) * 0.23;
  const at = (u: number, q: number) => {
    const edge = Math.abs(2 * u - 1), peak = 1 - Math.abs((u * poles) % 1 - 0.5) * 2;
    const h = tall * (0.81 + 0.19 * peak ** 1.6 - edge ** 6 * 0.23) * (1 - 0.49 * Math.abs(q * 2 - 1) ** 1.05);
    return v((u - 0.5) * W, h, (0.5 - q) * D);
  };
  s.net(nu, 16, (i, j) => ({ p: at(i / nu, j / 16), uv: [i / nu * W, j / 16 * D], c: j === 2 || j === 13 ? C(contrast) : dim(dark, j % 3 ? 1.15 : 0.83) }));
  for (let i = 0; i < poles; i++) {
    const p = at((i + 0.5) / poles, 0.5), f = at((i + 0.5) / poles, 0);
    for (const a of [p, f]) w.rod(a.clone().setY(0), a.clone().add(v(0, 0.065, 0)), 0.046, WOOD, { sides: 6 });
  }
  for (let i = 0; i <= poles; i++) for (const e of [-1, 1]) {
    const a = at(i / poles, e > 0 ? 0 : 1);
    guy(w, a, a.x * 1.05, e * (D / 2 + 0.35));
  }
  for (const end of [-1, 0, 1]) s.net(nu, 5, (i, j) => {
    const q = i / nu, p = end ? at(end > 0 ? 1 : 0, q) : at(q, 1);
    p.y *= j / 5;
    return { p, uv: [q * W, p.y], c: j === 2 ? C(contrast) : dim(dark, j === 0 ? 0.5 : 0.86) };
  });
  const rug = w.pick(["#c14329", "#3c7273", "#954131"], 19);
  w.box(W * 0.68, 0.028, D * 0.77, 0, 0.02, 0, rug);
  for (const e of [-1, 1]) for (const k of [0.23, 0.29]) w.box(W * 0.68, 0.012, D * 0.025, 0, 0.036, D * e * k, "#e5bc6c");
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
  const local = /house-dome|camp-brush|shelter-forager/.test(t.family) && aridCamp(t), barkHouse = /house-dome/.test(t.family);
  const grass = (barkHouse && local && w.r(54) < 0.5) || /san|great-basin|arid|camp-brush|shelter-forager/.test(t.family);
  const mat = /khoi|fulani/.test(t.family) || (barkHouse && w.r(54) >= 0.5);
  const bark = /algon|bark/.test(t.family) || (barkHouse && !mat && !grass), fly = /camp-dome/.test(t.family), leather = /tuareg/.test(t.family);
  const R = Math.min(t.W / 2 - 0.21, (t.D / 2 - 0.21) * (leather ? 1.48 : 1.29)), depth = Math.min(R, t.D / 2 - 0.21), flat = depth / R;
  const steep = /great-basin|shelter-forager|aboriginal-bark/.test(t.family) && w.r(56) < 0.37;
  const H = Math.max(1.06, Math.min(2.6, depth * ((steep ? 1.48 : leather || local ? 0.79 : bark ? 1.08 : 0.97) + w.r(51) * 0.24)));
  const finish = bark ? "planks" : mat ? "reed" : fly || leather ? "cloth" : "thatch";
  const tones = bark ? w.pick([["#bb9472", "#896348", "#d6b480"], ["#9a704d", "#80523a", "#c88a54"]], 2) :
    mat ? ["#cfab68", "#a56e38", "#f4cf80"] : fly ? w.pick([["#de5921", "#ffb333"], ["#45667c", "#6ba9be"]], 5) :
    leather ? ["#b15b36", "#7b362a", "#e4925a"] : w.pick([["#d7b574", "#ac763c", "#f0d089"], ["#b7a660", "#8e783d", "#ddc67c"], ["#c09a64", "#9f7748", "#dcc48a"]], 2);
  const courses = fly || leather ? 0 : Math.max(2, Math.round(H / (grass ? 0.46 : 0.72)));
  const curve = fly ? 2 : 1.53 + w.r(42) * 1.28;
  const line = (q: number) => steep ? (1 - q) ** 0.78 : (1 - q ** curve) ** (leather ? 0.36 : 0.52);
  dome(w, 0, 0, 0, R, H, { finish, tones, line, flat, courses });
  const lash = fly ? "#232d3a" : "#673820", reed = fly ? "#e6e8e8" : "#c19058";
  const poles = fly ? 4 : grass ? 0 : 6 + Math.floor(w.r(57) * 3), angle = Math.atan2(t.door, t.D / 2);
  for (let i = 0; i < poles; i++) {
    const a = angle + (i + 0.5) * Math.PI * 2 / poles;
    const spar = (j: number) => {
      const q = Math.sin(j * Math.PI / 16), r = R * line(q) + (mat || bark ? 0.052 : 0.022) * (1 - q ** 6);
      return v(Math.sin(a) * r, H * q + 0.027, Math.cos(a) * r * flat);
    };
    for (let j = 0; j < 8; j++) w.rod(spar(j), spar(j + 1), fly ? 0.022 : 0.03, fly ? lash : WOOD, { sides: 4, top: reed });
  }
  for (const q of fly ? [0.09] : grass ? [0.51, 0.8] : [0.34, 0.69]) {
    const r = R * line(q) + (grass ? 0.092 : fly ? 0.01 : 0.056);
    w.add(part(ring((fly ? 0.075 : 0.026) / r, 32), lash, [0, H * q, 0], [Math.PI / 2, 0, 0], [r, r * flat, r], 0.1));
  }
  // A sheet laid across the crown turns rain off the joins between mats.
  if (!steep && (mat || bark || (grass && local && w.r(85) > 0.65))) {
    const turn = w.r(81) * Math.PI, span = 0.38 + 0.1 * w.r(82);
    const crown = (u: number, v0: number, drop = 0) => {
      const x = u * span, z = v0 * 0.36, r = Math.hypot(x, z);
      const q = (1 - r ** (1 / 0.52)) ** (1 / curve);
      return v((x * Math.cos(turn) + z * Math.sin(turn)) * R, q * H + 0.074 - drop, (z * Math.cos(turn) - x * Math.sin(turn)) * depth);
    };
    w.sheet(finish).net(10, 8, (i, j) => {
      const edge = !i || i === 10 || !j || j === 8, fringe = 0.07 * w.r(i, 83);
      const u = Math.min(1, Math.max(-1, (i - 5) / 4)), z = Math.min(1, Math.max(-1, (4 - j) / 3));
      return { p: crown(u, z * (1 + fringe), edge ? 0.094 : 0), uv: [u * R * span, z * 0.36 * depth], c: dim(tones[2], edge ? 0.43 : 0.83 + 0.19 * w.r(i, 84)) };
    });
    for (const u of [-0.62, 0.62]) for (let j = 0; j < 4; j++) w.rod(crown(u, j / 2 - 1, -0.015), crown(u, j / 2 - 0.5, -0.015), 0.027, lash, { sides: 5 });
  }
  if (grass && !local) {
    w.add(part(ball(10, 6), tones[1], [0, H, 0], [0, 0, 0], [0.19, 0.11, 0.19], 0.12, tones[2]));
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      w.rod(v(0, H, 0), v(Math.cos(a) * 0.13, H + 0.16 + 0.07 * w.r(i), Math.sin(a) * 0.13), 0.055, tones[0], { sides: 5, end: 0.027 });
    }
    w.add(part(ring(0.18, 12), lash, [0, H + 0.105, 0], [Math.PI / 2, 0, 0], 0.126, 0.16));
  }
  const front = Math.hypot(Math.sin(angle) * R, Math.cos(angle) * depth) + (grass ? 0.23 : 0.17), rise = Math.min(0.81, H * (0.29 + 0.1 * w.r(2))), width = Math.min(0.56, R * 0.43);
  const point = (x: number, y: number, z: number) => v(x * Math.cos(angle) + z * Math.sin(angle), y, z * Math.cos(angle) - x * Math.sin(angle));
  const s = w.sheet(finish), arch = (i: number, d: number) => {
    const a = Math.PI * Math.min(1, Math.max(0, (i - 1) / 10)), x = width * Math.cos(a), y = i === 0 || i === 12 ? 0 : rise + width * Math.sin(a);
    return point(x, y, front - d);
  };
  // The arched reed tunnel runs back into the thatch. Its inside falls away in warm shade.
  s.net(12, 3, (i, j) => ({
    p: arch(i, [0, 0.075, 0.32, R * 0.69][j]), uv: [0.21 * i, j * 0.27],
    c: dim(tones[i % tones.length], [0.8, 1.1, 0.95, 0.42][j]),
  }), true);
  s.net(10, 4, (i, j) => {
    const p = arch(i + 1, 0.052);
    p.y *= j / 4;
    return { p, uv: [0.031 * i, j / 4], c: C("#221722").lerp(C("#a46239"), (1 - j / 4) ** 3 * 0.63) };
  }, true);
  for (let i = 0; i < 12; i++) w.rod(arch(i, 0), arch(i + 1, 0), 0.046, fly ? lash : reed, { sides: 6 });
  if (fly) return;
  if ((mat || grass) && w.r(58) < (mat ? 0.72 : 0.4)) {
    const left = point(-width - 0.11, rise + width * 0.89, front), right = point(width + 0.11, rise + width * 0.89, front);
    w.rod(left, right, 0.09, tones[1], { sides: 9, top: tones[2] });
    for (const u of [0.16, 0.84]) w.rod(left.clone().lerp(right, u - 0.024), left.clone().lerp(right, u + 0.024), 0.098, lash, { sides: 8 });
  }
  for (const x of [-width, width]) for (const y of [0.075, rise, rise + 0.055]) {
    w.rod(point(x, y - 0.023, front), point(x, y + 0.023, front), 0.064, y === rise ? lash : "#e3bf88", { sides: 7 });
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
  [/steppe-winter/, winterHouse],
  [/steppe-tent-(?!manchurian)|camp-felt/, (w, t) => ger(w, t, w.pick([{ felt: "#f6f1e6", trim: "#3f6f9a", door: "#a63c28", band: "#d9853a" }, { felt: "#f1e9d8", trim: "#b8402f", door: "#2f6a5a", band: "#d9a03a" }, { felt: "#e9ddc6", trim: "#a9713f", door: "#8a3a2a", band: "#c9783a" }], 5))],
  [/pastoral-tent-(sami|nenets|evenki|plains)|camp-cone|house-tent|steppe-tent-manchurian-forest/, (w, t) => cone3(w, t, /plains/.test(t.family) ? { finish: "cloth", tones: ["#f3e6ca", "#ecdcba"], bands: w.r(18) < 0.55 ? ["#b5402c", "#2f5f8a", "#d9a03a"] : undefined, poles: 13, h: 3.6 } : /evenki|manchurian-forest/.test(t.family) ? { finish: "planks", tones: ["#d9cbb0", "#c4b394"], h: 3 } : /sami/.test(t.family) ? { finish: "cloth", tones: ["#cdbb9a", "#bca985"], h: 2.8 } : { finish: "cloth", tones: ["#b79a74", "#a68964", "#c4a983"], h: /house-tent/.test(t.family) ? undefined : 3.1 })],
  [/camp-(leather|canvas)/, wedge],
  [/black-tent|camp-goat/, awninged],
  [/pastoral-tent-(fulani|tuareg)|camp-(dome|brush)|house-dome|forager-shelter-(san|khoi|great|algon|aboriginal|forager)/, shelter],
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
